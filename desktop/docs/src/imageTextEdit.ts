// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { readPref, writePref } from "./prefs";

export const IMAGE_TEXT_MODE_PREF = "misty-docs.imageText.mode";
export const IMAGE_TEXT_MODES = Object.freeze(["fill", "blur", "pixelate"]);
export const IMAGE_TEXT_COMMANDS = Object.freeze({
  fill: "imageText.fill",
  blur: "imageText.blur",
  pixelate: "imageText.pixelate",
  restore: "imageText.restore",
});

export function imageTextMode(view: typeof globalThis = globalThis): string {
  const stored: unknown = readPref(IMAGE_TEXT_MODE_PREF, "fill", view);
  return typeof stored === "string" && IMAGE_TEXT_MODES.includes(stored) ? stored : "fill";
}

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

export function createImageTextEdit(ed: ImageTextEd, { applyEditResult }: ImageTextIo) {
  const caret = (): ImageTextPosition | null => ed.selection?.focus ?? null;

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
    prepare(): boolean | Promise<boolean> {
      const doc = ed.doc;
      const selection = ed.selection;
      if (!doc || !selection || typeof doc.caretTextUnpainted !== "function") return true;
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
      if (unedited.length === 0) return true;
      return (async () => {
        for (const at of unedited) await edit(imageTextMode(), at);
        return true;
      })();
    },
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
