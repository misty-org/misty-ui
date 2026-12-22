// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// References ▸ Cross-reference (OO-005).
//
// Word's dialog, over the engine's `referenceTargets` / `insertCrossReference`.
// The mapping it turns on — which "Insert reference to" options a reference type
// offers, and when Word offers "Include above/below" — is in
// `cross_reference_model.mjs`, because it is a table and not a widget, and
// because ONLYOFFICE carries the same table as a switch statement inside its own
// view (`CrossReferenceDialog.js:289-350`) where nothing can test it.
//
// Insert leaves the dialog OPEN, as Word's does and as ONLYOFFICE's does
// (`insertReference()` at `:238` never closes); a document being cross-referenced
// usually needs several in a row.
import { t } from "./i18n";
import {
  CAPTION_KIND,
  REFERENCE_KINDS,
  aboveBelowEnabled,
  parseReferenceTargets,
  referenceToOptions,
} from "./cross_reference_model";
import type { ReferenceTarget } from "./cross_reference_model";
import { defineModal, type ModalController, type ModalOptions } from "./modal";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

/** Every string this dialog composes, as LITERAL `t()` calls.
 *
 *  Spelled out rather than built as `t(`crossRefDialog.refTo.${name}`)`, which
 *  reads better and does not work: `build-locale.mjs` extracts keys by reading
 *  the call sites, so an interpolated key is invisible to it and the build
 *  reports it as "called but undeclared". `file_pane.mjs` records the same
 *  lesson. A key a tool cannot see is a key no translator is ever shown. */
const REF_TO_TEXT: Readonly<Record<string, () => string>> = Object.freeze({
  entireCaption: () => t("crossRefDialog.refTo.entireCaption"),
  labelAndNumber: () => t("crossRefDialog.refTo.labelAndNumber"),
  captionText: () => t("crossRefDialog.refTo.captionText"),
  pageNumber: () => t("crossRefDialog.refTo.pageNumber"),
  aboveBelow: () => t("crossRefDialog.refTo.aboveBelow"),
  headingText: () => t("crossRefDialog.refTo.headingText"),
  headingNumber: () => t("crossRefDialog.refTo.headingNumber"),
  headingNumberNoContext: () => t("crossRefDialog.refTo.headingNumberNoContext"),
  headingNumberFullContext: () => t("crossRefDialog.refTo.headingNumberFullContext"),
  bookmarkText: () => t("crossRefDialog.refTo.bookmarkText"),
  paragraphNumber: () => t("crossRefDialog.refTo.paragraphNumber"),
  paragraphNumberNoContext: () => t("crossRefDialog.refTo.paragraphNumberNoContext"),
  paragraphNumberFullContext: () => t("crossRefDialog.refTo.paragraphNumberFullContext"),
  footnoteNumber: () => t("crossRefDialog.refTo.footnoteNumber"),
  endnoteNumber: () => t("crossRefDialog.refTo.endnoteNumber"),
});

const TYPE_TEXT: Readonly<Record<string, () => string>> = Object.freeze({
  heading: () => t("crossRefDialog.type.heading"),
  bookmark: () => t("crossRefDialog.type.bookmark"),
  footnote: () => t("crossRefDialog.type.footnote"),
  endnote: () => t("crossRefDialog.type.endnote"),
});

/** The heading over the target list. Word renames it per type ("For which
 *  heading", "For which footnote") because "For which caption" over a list of
 *  headings is a sentence that contradicts what is under it. */
const WHICH_TEXT: Readonly<Record<string, () => string>> = Object.freeze({
  [CAPTION_KIND]: () => t("crossRefDialog.forWhich.caption"),
  heading: () => t("crossRefDialog.forWhich.heading"),
  bookmark: () => t("crossRefDialog.forWhich.bookmark"),
  footnote: () => t("crossRefDialog.forWhich.footnote"),
  endnote: () => t("crossRefDialog.forWhich.endnote"),
});

/** `"k:heading"` for one of the engine's fixed kinds, `"c:Figure"` for a caption
 *  label. Prefixed because a document may legitimately use a caption label
 *  spelled "heading", and an unprefixed value would then name two things. */
function typeValue(kind: string, label?: string): string {
  return label === undefined ? `k:${kind}` : `c:${label}`;
}

/** The `{ kind, engineKind, label }` a type value stands for. `kind` is what the
 *  option mapping keys on; `engineKind` is what `referenceTargets` takes, which
 *  for a caption IS the label. */
function typeOf(value: unknown): { kind: string; engineKind: string; label: string } {
  const rest = String(value ?? "").slice(2);
  return String(value ?? "").startsWith("c:")
    ? { kind: CAPTION_KIND, engineKind: rest, label: rest }
    : { kind: rest, engineKind: rest, label: "" };
}

export interface CrossReferenceInsertOptions {
  caretNode: string;
  caretOffset: number;
  targetNode: string;
  referenceTo: string;
  hyperlink: boolean;
  includeAboveBelow: boolean;
}

export interface CrossReferenceDialogIo {
  getDoc(): WasmDocument | null | undefined;
  caret(): { node: string; offset: number } | null | undefined;
  aboveBelowSupported(): boolean;
  mutationBlocked(): boolean;
  insert(options: CrossReferenceInsertOptions): Promise<boolean>;
  status(text: string, kind?: string): void;
  registerModal?(dialog: HTMLElement, options: ModalOptions): ModalController;
  fallbackFocus?: ModalOptions["fallbackFocus"];
}

/** One option of a combo: its value and the words it shows. */
export interface CrossReferenceOption {
  value: string;
  label: string;
}

/** What the Cross-reference dialog renders: both combos and their picks, the two switches, the heading over the
 *  targets and the targets themselves, the one picked (and the one picked by hand, `active`), and the secondary
 *  button's key. */
export const crossReferenceSlice = defineSlice("crossReference", () => ({
  types: [] as readonly CrossReferenceOption[],
  type: "",
  referenceTos: [] as readonly CrossReferenceOption[],
  referenceTo: "",
  hyperlink: true,
  aboveBelow: false,
  aboveBelowDisabled: true,
  aboveBelowTitle: null as string | null,
  which: "",
  targets: null as readonly ReferenceTarget[] | null,
  selected: "",
  active: "",
  doneKey: "confirmDialog.cancel",
}));

/** The dialog's own handlers, for its component. */
export const crossReferenceActions = defineLocal("crossReference", () => ({
  close: () => {},
  type: (_value: string) => {},
  referenceTo: (_value: string) => {},
  select: (_node: string) => {},
  insert: () => {},
}));

export interface CrossReferenceDialog {
  open(): void;
  close(): void;
}

/**
 * Builds the Cross-reference dialog over the markup already in the page.
 *
 * `io`:
 *   `getDoc()`          the open document, or null
 *   `caret()`           `{ node, offset }` the reference is inserted at
 *   `aboveBelowSupported()` whether this build's `insertCrossReference` carries
 *                       the include-above/below argument
 *   `mutationBlocked()` true (having said why) when the review mode refuses
 *   `insert(options)`   Promise<boolean>; one gated, undoable engine call
 *   `status(text, kind)` the status line
 *   `registerModal(dialog, options)` the host's modal registry
 *   `fallbackFocus()`   where focus goes when the opener has gone away
 */
export function createCrossReferenceDialog(io: CrossReferenceDialogIo): CrossReferenceDialog {
  const scope = currentScope();
  const state = () => crossReferenceSlice.get(scope);
  const set = (patch: Partial<ReturnType<typeof state>>) => crossReferenceSlice.set(scope, patch);

  let targets: ReferenceTarget[] = [];
  let selectedNode = "";

  const modal = defineModal("crossReference", {
    initialFocus: () => elementOf(scope, "crossRefType"),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  function close() {
    modal.close();
  }

  /** Word's secondary button: "Cancel" until a reference has been inserted,
   *  then "Close" (audit DIALOGS-13), since after an insert there is nothing
   *  left to cancel. The key is swapped too, so a relabel keeps the right word. */
  function reflectDone(inserted: boolean) {
    const key = inserted ? "fieldDialog.close.title" : "confirmDialog.cancel";
    set({ doneKey: key });
  }

  /** "Include above/below" is live only where Word offers it AND where the engine
   *  can carry it. Two different refusals, and the difference matters to the
   *  reader: "Word does not offer it for this kind of reference" is a rule they
   *  can work with, "the engine cannot do it yet" is a gap. Collapsing them into
   *  one greyed box with one sentence would be the more comfortable lie.
   *
   *  The engine half is DETECTED rather than assumed, from the arity of the
   *  binding this build is running against, so the switch comes alive the moment
   *  `insertCrossReference` grows its sixth parameter instead of waiting for a
   *  webapp commit to notice. */
  function reflectAboveBelow() {
    const { kind } = typeOf(state().type);
    const offered = aboveBelowEnabled(kind, state().referenceTo);
    const carried = io.aboveBelowSupported();
    const disabled = !offered || !carried;
    set({
      aboveBelowDisabled: disabled,
      ...(disabled ? { aboveBelow: false } : {}),
      aboveBelowTitle: !offered
        ? t("crossRefDialog.aboveBelowNotForThis")
        : carried
          ? ""
          : t("crossRefDialog.aboveBelowUnavailable"),
    });
  }

  /** Paints the target list and returns whether anything is in it. */
  function fillTargets() {
    set({ targets: [...targets], selected: selectedNode, active: "" });
    return targets.length > 0;
  }

  function selectTarget(node: string) {
    selectedNode = node;
    set({ selected: node, active: node });
  }

  /** Reads the targets for the selected type. ONE engine walk per type change,
   *  which is what `referenceTargets` promises; nothing here calls it per row. */
  function loadTargets() {
    const doc = io.getDoc();
    const { engineKind } = typeOf(state().type);
    if (!doc || !engineKind) {
      targets = [];
      selectedNode = "";
      fillTargets();
      return;
    }
    try {
      targets = parseReferenceTargets(doc.referenceTargets(engineKind));
    } catch (error) {
      targets = [];
      io.status((error as { message?: string } | null)?.message ?? String(error), "error");
    }
    selectedNode = targets[0]?.node ?? "";
    fillTargets();
  }

  /** Rebuilds the "Insert reference to" combo for the selected type, keeping the
   *  author's choice when the new type also offers it — Word does the same
   *  (`CrossReferenceDialog.js:352-356`). */
  function fillReferenceTo() {
    const { kind } = typeOf(state().type);
    const previous = state().referenceTo;
    const options = referenceToOptions(kind);
    set({
      referenceTos: options.map(({ referenceTo, name }) => ({
        value: referenceTo,
        label: (name === undefined ? undefined : REF_TO_TEXT[name]?.()) ?? name ?? "",
      })),
      referenceTo: options.some((option) => option.referenceTo === previous) ? previous : (options[0]?.referenceTo ?? ""),
      which: WHICH_TEXT[kind]?.() ?? "",
    });
    reflectAboveBelow();
  }

  /** Fills the type combo: the engine's four fixed kinds, then one row per
   *  caption label the document uses. The labels come from the engine's own
   *  union with Word's built-ins, so "Figure" is offered in a document that has
   *  no figures yet — and a label the document invented is offered too, which is
   *  the case a hardcoded list of three cannot serve. */
  function fillTypes(labels: readonly string[]) {
    const previous = state().type;
    const types: CrossReferenceOption[] = [
      ...REFERENCE_KINDS.map((kind) => ({ value: typeValue(kind), label: TYPE_TEXT[kind]?.() ?? kind })),
      ...labels.map((label) => ({ value: typeValue(CAPTION_KIND, label), label })),
    ];
    set({ types, type: types.some((option) => option.value === previous) ? previous : (types[0]?.value ?? "") });
  }

  function open() {
    const doc = io.getDoc();
    if (!doc || !io.caret() || io.mutationBlocked()) return;
    let labels: string[] = [];
    try {
      labels = doc.captionLabels();
    } catch (error) {
      io.status((error as { message?: string } | null)?.message ?? String(error), "error");
      return;
    }
    fillTypes(labels);
    fillReferenceTo();
    loadTargets();
    reflectDone(false);
    modal.open();
  }

  async function insert() {
    const caret = io.caret();
    if (!caret || !selectedNode) return;
    const inserted = await io.insert({
      caretNode: caret.node,
      caretOffset: caret.offset,
      targetNode: selectedNode,
      referenceTo: state().referenceTo,
      hyperlink: state().hyperlink,
      // Passed whatever the binding's arity: a sixth argument to a five-argument
      // function is ignored in JS, and the checkbox is disabled-and-clear in that
      // build anyway, so the value is `false` either way.
      includeAboveBelow: state().aboveBelow,
    });
    if (!inserted) return;
    io.status(t("crossReference.inserted"));
    reflectDone(true);
    // The dialog stays open (Word, ONLYOFFICE), so the list has to be refreshed
    // rather than left describing the document as it was before the insert —
    // page numbers move, and the reference itself is now part of the flow.
    loadTargets();
  }

  Object.assign(crossReferenceActions(scope), {
    close,
    type: (value: string) => {
      set({ type: value });
      fillReferenceTo();
      loadTargets();
    },
    referenceTo: (value: string) => {
      set({ referenceTo: value });
      reflectAboveBelow();
    },
    select: selectTarget,
    insert: () => void insert(),
  });

  return { open, close };
}
