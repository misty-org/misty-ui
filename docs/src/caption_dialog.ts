// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// References ▸ Insert caption (OO-005).
//
// Word's dialog, over the engine's `captionLabels` / `captionEntries` /
// `insertCaption`. Everything that is a RULE rather than a widget — which
// numbering formats exist, what the composed caption reads as, which sequence
// number a new caption takes — is in `cross_reference_model.mjs` and unit-tested
// in node; what is here is the dialog, and it owns no vocabulary of its own
// beyond the nine heading levels it has to generate.
//
// The module adopts markup already in `editor.html` by id, the way
// `drop_cap.mjs` and `bookmark_manager.mjs` do, so the dialog's structure stays
// readable in the document it renders in and this file stays about behaviour.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import {
  NUMBER_FORMATS,
  SEPARATORS,
  captionPreview,
  captionsBefore,
  formatSequenceNumber,
  mergeCaptionLabels,
  nextCaptionNumber,
  parseCaptionEntries,
} from "./cross_reference_model";
import type { CaptionEntry } from "./cross_reference_model";
import { defineModal } from "./modal";
import type { ModalController, ModalOptions } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export interface CaptionInsertOptions {
  targetNode: string;
  label: string;
  text: string;
  position: string;
  excludeLabel: boolean;
  numberFormat: string;
  chapterLevel: number;
  separator: string;
}

export interface CaptionDialogIo {
  getDoc: () => WasmDocument | null;
  targetNode: () => string | null;
  mutationBlocked: () => boolean;
  insert: (options: CaptionInsertOptions) => Promise<boolean>;
  inserted?: () => void;
  status: (text: string, kind?: string) => void;
  registerModal: (dialog: HTMLElement, options: ModalOptions) => ModalController;
  fallbackFocus: () => HTMLElement | null;
}

export interface CaptionDialog {
  open: () => void;
  close: () => void;
}

/** What the Insert caption dialog (`ui/CaptionDialog.tsx`) shows: every field's value, the label combo's rows,
 *  whether the inline New label row shows, whether Delete label can run, and the composed preview. */
export const captionDialogSlice = defineSlice("captionDialog", () => ({
  labels: [] as readonly string[],
  label: "",
  text: "",
  position: "below",
  excludeLabel: false,
  numberFormat: "arabic",
  includeChapter: false,
  chapterLevel: "1",
  separator: "hyphen",
  newLabelShown: false,
  newLabel: "",
  deleteDisabled: false,
  preview: "",
}));

/** The fields a person changes in the dialog. */
export type CaptionDialogField = "label" | "text" | "position" | "excludeLabel" | "numberFormat" | "includeChapter" | "chapterLevel" | "separator" | "newLabel";

/** A change to some of those fields. */
export type CaptionDialogPatch = Partial<Pick<ReturnType<typeof captionDialogSlice.get>, CaptionDialogField>>;

/** The dialog's handlers, for `ui/CaptionDialog.tsx`. */
export const captionDialogHooks = defineLocal("captionDialog", () => ({
  change: null as ((patch: CaptionDialogPatch) => void) | null,
  newLabel: null as (() => void) | null,
  addLabel: null as (() => void) | null,
  deleteLabel: null as (() => void) | null,
  submit: null as (() => void) | null,
  close: null as (() => void) | null,
}));

/** What the preview puts where the chapter number will go. The real value comes
 *  from a STYLEREF to the nearest heading of the chosen level, which only the
 *  engine can resolve, so a digit here would be a guess presented as a fact. */
const CHAPTER_PLACEHOLDER = "#";

/** Word's three built-in labels, which cannot be deleted from the combo — the
 *  `type: 0` rows of `CaptionDialog.js:165-168`. The engine unions the same
 *  three into `captionLabels()`, so this list only decides what Delete refuses;
 *  it is never what populates the combo. */
const BUILT_IN_LABELS = ["Equation", "Figure", "Table"];

/**
 * Builds the Insert caption dialog over the markup already in the page.
 *
 * `io` is its whole contact with the application:
 *
 *   `getDoc()`          the open document, or null
 *   `targetNode()`      the block the caption attaches to: the caret's
 *                       paragraph, which is also the paragraph that holds a
 *                       selected picture or table
 *   `mutationBlocked()` true (having said why) when the review mode refuses
 *   `insert(options)`   Promise<boolean>; one gated, undoable engine call
 *   `inserted()`        optional; run after a successful insert, for state the
 *                       insert invalidates (the stale-caption count)
 *   `status(text, kind)` the status line
 *   `registerModal(dialog, options)` the host's modal registry
 *   `fallbackFocus()`   where focus goes when the opener has gone away
 */
export function createCaptionDialog(io: CaptionDialogIo): CaptionDialog {
  const scope = currentScope();
  const state = () => captionDialogSlice.get(scope);
  const set = (patch: Partial<ReturnType<typeof state>>) => captionDialogSlice.set(scope, patch);

  /** Labels the author added in this session and has not used yet. They are not
   *  in the document, so the engine cannot report them; ONLYOFFICE keeps the
   *  same list in `localStorage` (`CaptionDialog.js:159-163`). Ours is
   *  session-scoped deliberately: a label is document content, and a list that
   *  outlives the document it was invented for is how one document's vocabulary
   *  leaks into the next. */
  const sessionLabels: string[] = [];

  /** The document's captions, in document order, read ONCE per open. Two
   *  separate walks (one for the labels, one for the entries) would make opening
   *  the dialog O(2·document); the engine already promises one walk each, and
   *  this reads each exactly once and then previews from memory as the user
   *  types. */
  let entries: CaptionEntry[] = [];
  let targetIndex = 0;

  const modal = defineModal("caption", {
    initialFocus: () => elementOf(scope, "captionText"),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  function close() {
    modal.close();
  }

  /** The label the combo is on, or "" while the document has none at all. */
  function currentLabel(): string {
    return state().label ?? "";
  }

  /** Delete is for a label the AUTHOR invented and has not used. A built-in and
   *  a label some caption in the document already carries both have to stay, or
   *  the combo would stop offering a label the document is full of. */
  function reflectDeleteState() {
    const label = currentLabel();
    const removable =
      !!label &&
      !BUILT_IN_LABELS.includes(label) &&
      !entries.some((entry) => entry.label === label);
    set({ deleteDisabled: !removable });
  }

  /** Repaints the whole composed caption. This is the one thing Word gets for
   *  free by prefilling its input and we have to do deliberately. */
  function reflectPreview() {
    const s = state();
    const label = currentLabel();
    const number = formatSequenceNumber(
      nextCaptionNumber(entries, label, targetIndex),
      s.numberFormat,
    );
    set({
      preview: captionPreview({
        label,
        number,
        text: s.text,
        excludeLabel: s.excludeLabel,
        chapter: s.includeChapter ? CHAPTER_PLACEHOLDER : "",
        separator: s.separator,
      }),
    });
  }

  function reflectAll() {
    reflectDeleteState();
    reflectPreview();
  }

  /** Refills the label combo, keeping the author on the label they had. */
  function fillLabels(labels: readonly string[], keep: string | undefined) {
    set({ labels, label: keep && labels.includes(keep) ? keep : (labels[0] ?? "") });
  }

  function open() {
    const doc = io.getDoc();
    const node = io.targetNode();
    if (!doc || !node || io.mutationBlocked()) return;
    let labels: string[] = [];
    try {
      labels = mergeCaptionLabels(doc.captionLabels(), sessionLabels);
      entries = parseCaptionEntries(doc.captionEntries());
    } catch (error) {
      console.warn("caption read ignored:", (error as { message?: unknown } | null)?.message ?? error);
      io.status(((error as { message?: unknown } | null)?.message as string | undefined) ?? String(error), "error");
      return;
    }
    targetIndex = captionsBefore(entries, node);
    fillLabels(labels, currentLabel());
    set({ newLabelShown: false });
    reflectAll();
    modal.open();
  }

  function addLabel() {
    const label = state().newLabel.trim();
    if (!label) {
      io.status(t("captionDialog.labelNameRequired"), "error");
      elementOf(scope, "captionNewLabelInput")?.focus();
      return;
    }
    sessionLabels.push(label);
    fillLabels(mergeCaptionLabels([...state().labels], sessionLabels), label);
    set({ newLabel: "", newLabelShown: false });
    reflectAll();
    elementOf(scope, "captionLabel")?.focus();
  }

  const hooks = captionDialogHooks(scope);
  hooks.newLabel = () => {
    commit(() => set({ newLabelShown: true }));
    elementOf(scope, "captionNewLabelInput")?.focus();
  };
  hooks.addLabel = () => commit(addLabel);
  hooks.deleteLabel = () => {
    const label = currentLabel();
    const at = sessionLabels.indexOf(label);
    if (at === -1) {
      io.status(t("captionDialog.labelNotRemovable"), "error");
      return;
    }
    sessionLabels.splice(at, 1);
    const kept = state().labels.filter((value) => value !== label);
    commit(() => {
      fillLabels(kept, kept[0]);
      reflectAll();
    });
    elementOf(scope, "captionLabel")?.focus();
  };
  hooks.change = (patch) => {
    set(patch);
    if (patch.text !== undefined && Object.keys(patch).length === 1) reflectPreview();
    else if (patch.newLabel === undefined && patch.position === undefined) reflectAll();
  };
  hooks.close = close;
  hooks.submit = async () => {
    const label = currentLabel();
    if (!label) return;
    const s = state();
    const inserted = await io.insert({
      targetNode: io.targetNode()!,
      label,
      text: s.text,
      position: s.position,
      excludeLabel: s.excludeLabel,
      numberFormat: NUMBER_FORMATS.includes(s.numberFormat) ? s.numberFormat : "arabic",
      chapterLevel: s.includeChapter ? Number(s.chapterLevel) || 1 : 0,
      separator: SEPARATORS.includes(s.separator) ? s.separator : "hyphen",
    });
    if (!inserted) return;
    close();
    io.inserted?.();
    io.status(t("caption.inserted"));
  };

  return { open, close };
}
