// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Editing the text in a picture (`docs/182` §20b): what the editor does
// around the engine's image-text line boxes (`misty-docs-wasm`'s
// `image_text.rs`).
//
// A scanned PDF page opens as its picture with a line box over each line OCR
// read, its text laid out but not painted: the page shows the scan's own
// pixels, and a misread shows only once that line is edited. This module is
// the one place that knows that:
//
//   * `prepare()` runs at the edit choke point (`runEdit` for text edits,
//     `runToolbarEdit` for formatting) BEFORE the edit. When the caret's text
//     is unpainted (`caretTextUnpainted`, the cost of `caretFormat`, no
//     document walk) and the box is over a picture, the box is made editable
//     first (`editImageText`): the ink under it is erased in a patch picture
//     and its text is painted in the ink's measured colour, height and
//     weight. One undo step of its own, so undo takes the typing away first
//     and then the patch: the original pixels, exactly.
//   * The commands (palette, and the right-click menu over a line box): the
//     three ways the original text is taken away under an edited line (Fill,
//     the default, Blur, Pixelate: what Acrobat's and Photos' editors offer)
//     and Restore original. A choice made for one line becomes the default
//     for the next (a per-viewer preference). Each is DISABLED WITH THE
//     REASON outside a line box (SKILL §10).
//
// Nothing here is shown until a document has image text: the commands sit in
// the palette and appear in the context menu only over a line box (owner
// rule: new features must not degrade the UI).
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { readPref, writePref } from "./prefs";

/** The per-viewer preference naming the fill an edit erases with. */
export const IMAGE_TEXT_MODE_PREF = "misty-docs.imageText.mode";
/** The fills, in menu order. */
export const IMAGE_TEXT_MODES = Object.freeze(["fill", "blur", "pixelate"]);
/** The command ids. */
export const IMAGE_TEXT_COMMANDS = Object.freeze({
  fill: "imageText.fill",
  blur: "imageText.blur",
  pixelate: "imageText.pixelate",
  restore: "imageText.restore",
});

/** The stored mode, or `fill`. Pure over `view`. */
export function imageTextMode(view: typeof globalThis = globalThis): string {
  const stored: unknown = readPref(IMAGE_TEXT_MODE_PREF, "fill", view);
  return typeof stored === "string" && IMAGE_TEXT_MODES.includes(stored) ? stored : "fill";
}

/** Why a picture-text command cannot run in `state` (`""`, `"unedited"`,
 *  `"edited"`), as a catalogue key, or `""` when it can. Pure. */
export function imageTextRefusal(command: string, state: string): string {
  if (!state) return "imageText.reason.noBox";
  if (command === IMAGE_TEXT_COMMANDS.restore && state !== "edited") return "imageText.reason.notEdited";
  return "";
}

export interface ImageTextPosition {
  node: string;
  offset: number;
}

export interface ImageTextEd {
  readonly doc: WasmDocument | null;
  readonly selection: { focus: ImageTextPosition; anchor?: ImageTextPosition | null } | null;
  readonly currentRevision: unknown;
  setStatus(text: string, kind?: string): void;
}

export interface ImageTextIo {
  applyEditResult: (res: EditResult, options?: { keepSelection?: boolean; keepView?: boolean }) => Promise<void>;
}

export interface ImageTextCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => void | Promise<void>;
}

/**
 * @param {object} ed the editor context.
 * @param {{ applyEditResult: (res: object, options?: object) => Promise<void> }} io
 */
export function createImageTextEdit(ed: ImageTextEd, { applyEditResult }: ImageTextIo) {
  const caret = (): ImageTextPosition | null => ed.selection?.focus ?? null;

  /** The state of the line box holding paragraph `node`. The engine finds the
   *  box with one walk of the top-level paragraphs, so the answer is kept per
   *  (document revision, paragraph): a menu or the palette built twice at the
   *  same caret asks once, and typing never asks (`prepare` gates on the
   *  O(1) `caretTextUnpainted` first). */
  let memo = { key: "", state: "" };
  function stateOf(node: string | null | undefined): string {
    if (!ed.doc || node == null || typeof ed.doc.imageTextState !== "function") return "";
    const key = `${ed.currentRevision}|${node}`;
    if (memo.key === key) return memo.state;
    let state = "";
    try {
      state = ed.doc.imageTextState(node) || "";
    } catch {
      state = "";
    }
    memo = { key, state };
    return state;
  }
  const atCaret = () => stateOf(caret()?.node);

  /** Erases the ink under the line box at `at` (the caret by default) by
   *  `mode`; the selection stays. */
  async function edit(mode: string, at: ImageTextPosition | null = caret()): Promise<boolean> {
    if (!ed.doc || !at) return false;
    let res: EditResult;
    try {
      res = ed.doc.editImageText(at.node, at.offset, mode);
    } catch (error) {
      ed.setStatus(t(String((error as { message?: unknown } | null)?.message ?? error)), "error");
      return false;
    }
    await applyEditResult(res, { keepSelection: true, keepView: true });
    return true;
  }

  return {
    atCaret,
    /** Before a text edit at the caret: makes an unedited line box editable.
     *  Always lets the edit go on (a refusal is said, not silent). */
    prepare(): boolean | Promise<boolean> {
      const doc = ed.doc;
      const selection = ed.selection;
      if (!doc || !selection || typeof doc.caretTextUnpainted !== "function") return true;
      // Both ends of a selection: a range from one line box into another
      // makes both editable (the lines between them are whole paragraphs the
      // edit removes or keeps, each in its own box).
      const ends: ImageTextPosition[] = [selection.focus];
      if (selection.anchor && selection.anchor.node !== selection.focus.node) ends.push(selection.anchor);
      const unedited: ImageTextPosition[] = [];
      for (const at of ends) {
        let unpainted = false;
        try {
          unpainted = doc.caretTextUnpainted(at.node, at.offset);
        } catch {
          unpainted = false;
        }
        if (unpainted && stateOf(at.node) === "unedited") unedited.push(at);
      }
      // Ordinary typing must stay synchronous until the edit thunk runs. An
      // unconditional async boundary lets a burst of keydowns all observe the
      // same selected range, so only the first character survives.
      if (unedited.length === 0) return true;
      return (async () => {
        for (const at of unedited) await edit(imageTextMode(), at);
        return true;
      })();
    },
    /** The registry rows: the palette and the right-click menu. */
    commands(state: string = atCaret()): ImageTextCommand[] {
      const fill = (mode: string): ImageTextCommand => {
        const refusal = imageTextRefusal(IMAGE_TEXT_COMMANDS[mode as keyof typeof IMAGE_TEXT_COMMANDS], state);
        return {
          id: IMAGE_TEXT_COMMANDS[mode as keyof typeof IMAGE_TEXT_COMMANDS],
          label: ({ fill: t("imageText.fill.command"), blur: t("imageText.blur.command"), pixelate: t("imageText.pixelate.command") } as Record<string, string>)[mode],
          group: "Picture text",
          kw: `picture image scan text edit erase background ${mode} ocr`,
          enabled: !refusal,
          disabledReason: refusal ? t(refusal) : "",
          run: () => {
            writePref(IMAGE_TEXT_MODE_PREF, mode);
            void edit(mode);
          },
        };
      };
      const restoreRefusal = imageTextRefusal(IMAGE_TEXT_COMMANDS.restore, state);
      return [
        ...IMAGE_TEXT_MODES.map(fill),
        {
          id: IMAGE_TEXT_COMMANDS.restore,
          label: t("imageText.restore.command"),
          group: "Picture text",
          kw: "picture image scan text restore original revert undo erase",
          enabled: !restoreRefusal,
          disabledReason: restoreRefusal ? t(restoreRefusal) : "",
          run: async () => {
            const at = caret();
            if (!ed.doc || !at) return;
            let res: EditResult;
            try {
              res = ed.doc.restoreImageText(at.node);
            } catch (error) {
              ed.setStatus(t(String((error as { message?: unknown } | null)?.message ?? error)), "error");
              return;
            }
            await applyEditResult(res, { keepView: true });
          },
        },
      ];
    },
  };
}
