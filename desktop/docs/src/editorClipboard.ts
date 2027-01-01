// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { extractMarker, htmlToRuns, htmlToStructured } from "./clipboard";
import { modalIsOpen } from "./modal";
import { textToRuns } from "./pastePicture";
import { externalPasteLossMessage, pasteLossMessage, structureFamilies } from "./pasteLoss";
import { editorSignal } from "./domRoot";
import { defineLocal, defineSlice, type DocsScope } from "./scope";
import { setDocsUi } from "./docsUiStore";

export interface EditorClipboardPosition {
  node: string;
  offset: number;
}

export interface EditorClipboardSelection {
  anchor: EditorClipboardPosition;
  focus: EditorClipboardPosition;
}

export interface EditorClipboardRunEditOptions {
  typing?: boolean;
  text?: boolean;
  gate?: boolean;
  keepView?: boolean;
  keepSelection?: boolean;
}

export interface EditorClipboardRun {
  [key: string]: unknown;
  text?: string;
  paragraphBreak?: boolean;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  sizeHalfPoints?: number;
  color?: string;
  highlight?: string;
  vertAlign?: string;
  font?: string;
  href?: string;
}

export interface EditorClipboardEd {
  readonly scope: DocsScope;
  doc: WasmDocument | null;
  selection: EditorClipboardSelection | null;
  reviewMode: string;
  pendingFormat: unknown;
  revisionUnreadable: boolean;
  currentRevision: number | null;
  viewportEl: HTMLElement;
  pagesEl: HTMLElement;
  editorTextInputEl: HTMLElement | null;
  contentControls: { typeIntoPlaceholder(text: string): boolean | Promise<boolean> };
  autoCorrect: { afterPaste(text: string): Promise<unknown> };
  objectInsert: {
    pasteRunsAsPicture(
      runs: EditorClipboardRun[],
      opts: { beforeInsert: () => Promise<void> },
    ): Promise<unknown>;
  };
  isInteractiveChromeTarget(target: EventTarget | null): boolean;
  eventTargetsEditor(event: Event): boolean;
  hasRange(): boolean | null;
  blockMutationInViewing(): boolean;
  blockUntrackedInSuggesting(): boolean;
  copySelection(event?: ClipboardEvent | null): Promise<boolean | undefined>;
  setStatus(text: string, kind?: string, opts?: { timeout?: number }): void;
  runEdit(thunk: () => EditResult, opts?: EditorClipboardRunEditOptions): Promise<boolean>;
  breakTypingSession(): void;
  typingSessionForKey(): number;
  applyEditResult(res: EditResult): Promise<unknown>;
  insertImageFromBlob(blob: Blob): Promise<unknown>;
  focusEditorSurface(): void;
  positionEditorTextInput(): void;
}

export const pasteOptionsSlice = defineSlice("pasteOptions", () => ({
  shown: false,
  open: false,
  opensUp: false,
  mergeShown: true,
}));

export const pasteOptionsHooks = defineLocal("pasteOptions", () => ({
  keepSource: (): void => {},
  merge: (): void => {},
  textOnly: (): void => {},
  picture: (): void => {},
  toggle: (_event: MouseEvent): void => {},
  menuKeyDown: (_event: KeyboardEvent): void => {},
}));

export function createClipboard(ed: EditorClipboardEd) {
  function editorClipboardEvent(event: Event) {
    return ed.doc && ed.selection && !ed.isInteractiveChromeTarget(event.target) && ed.eventTargetsEditor(event);
  }

  function editorTextInputEvent(event: Event) {
    return ed.doc && ed.selection && !ed.isInteractiveChromeTarget(event.target) && ed.eventTargetsEditor(event);
  }

  async function cut(event: ClipboardEvent | null = null) {
    if (!ed.hasRange()) return;
    if (ed.blockMutationInViewing()) return;
    const copied = await ed.copySelection(event);
    if (!copied) return;
    const { anchor, focus } = ed.selection!;
    if (ed.reviewMode === "suggesting" && anchor.node !== focus.node) {
      ed.setStatus("Cross-paragraph cuts cannot be tracked yet; switch to Editing to cut", "error");
      return;
    }
    await ed.runEdit(() => ed.reviewMode === "suggesting" && anchor.node === focus.node
      ? ed.doc!.suggestDelete(anchor.node, Math.min(anchor.offset, focus.offset), Math.max(anchor.offset, focus.offset), undefined, new Date().toISOString())
      : ed.doc!.deleteSelection(anchor.node, anchor.offset, focus.node, focus.offset), { text: true });
  }

  async function pasteText(text: string, actionKind = "paste") {
    if (!ed.doc || !ed.selection) return;
    if (!text) return;
    const { anchor, focus } = ed.selection;
    const placeholder =
      actionKind === "typing" && !ed.hasRange() && !text.includes("\n") && ed.contentControls.typeIntoPlaceholder(text);
    if (placeholder) {
      await placeholder;
      return;
    }
    const sameParagraph = anchor.node === focus.node && !text.includes("\n");
    if (ed.reviewMode === "suggesting" && sameParagraph) {
      const start = Math.min(anchor.offset, focus.offset);
      const end = Math.max(anchor.offset, focus.offset);
      await ed.runEdit(() => end > start
        ? ed.doc!.suggestReplace(anchor.node, start, end, text, undefined, new Date().toISOString())
        : ed.doc!.suggestInsert(anchor.node, start, text, undefined, new Date().toISOString()), { text: true });
      return;
    }
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Multi-paragraph paste cannot be tracked yet; switch to Editing to paste it", "error");
      return;
    }
    const landed = await ed.runEdit(() => ed.doc!.insertPlainTextAs(anchor.node, anchor.offset, focus.node, focus.offset, text, actionKind), { text: true });
    if (landed && actionKind === "paste") await ed.autoCorrect.afterPaste(text);
  }

  async function commitComposedText(text: string) {
    if (!text) return;
    ed.pendingFormat = null;
    await pasteText(text, "typing");
  }

  async function pasteTrackedRichRuns(runs: unknown) {
    if (!ed.doc || !ed.selection || ed.hasRange()) return false;
    if (!Array.isArray(runs) || runs.some((run: EditorClipboardRun) => run.paragraphBreak)) return false;
    const insertable = (runs as EditorClipboardRun[]).filter((run) => !run.paragraphBreak && run.text);
    if (!insertable.length) return false;

    ed.breakTypingSession();
    const session = ed.typingSessionForKey();
    let node = ed.selection.focus.node;
    let offset = ed.selection.focus.offset;
    for (const run of insertable) {
      const applied = await ed.runEdit(
        () => ed.doc!.suggestStyledInsert(
          node,
          offset,
          run.text!,
          run.bold,
          run.italic,
          run.underline,
          run.strike,
          run.sizeHalfPoints,
          run.color,
          run.highlight,
          run.vertAlign,
          run.font,
          undefined,
          new Date().toISOString(),
          session,
        ),
        { typing: true },
      );
      if (!applied) break;
      node = ed.selection!.focus.node;
      offset = ed.selection!.focus.offset;
    }
    ed.breakTypingSession();
    return true;
  }

  async function pasteRichRunsJson(runsJson: string) {
    if (!ed.doc || !ed.selection) return;
    lastRichPasteJson = runsJson;
    if (ed.reviewMode === "suggesting") {
      let runs: unknown = null;
      try {
        runs = JSON.parse(runsJson);
      } catch { }
      if (await pasteTrackedRichRuns(runs)) return;
      const text = Array.isArray(runs)
        ? (runs as EditorClipboardRun[]).map((run) => run.paragraphBreak ? "\n" : String(run.text ?? "")).join("")
        : "";
      if (text) {
        await pasteText(text, "paste");
        return;
      }
      ed.blockUntrackedInSuggesting();
      return;
    }
    const { anchor, focus } = ed.selection;
    await ed.runEdit(() =>
      ed.doc!.pasteRichRuns(anchor.node, anchor.offset, focus.node, focus.offset, runsJson),
    { text: true });
  }

  async function pasteHtml(html: string) {
    if (!html) return false;
    const internal = extractMarker(html);
    if (internal) {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(internal);
      } catch { }
      if (parsed && !Array.isArray(parsed) && typeof parsed === "object" && Array.isArray((parsed as { blocks?: unknown }).blocks)) {
        const structured = parsed as { blocks: unknown[]; runs?: unknown };
        const fragment = JSON.stringify({ blocks: structured.blocks });
        const insert = (a: EditorClipboardPosition, f: EditorClipboardPosition) => ed.doc!.pasteStructured(a.node, a.offset, f.node, f.offset, fragment);
        if (ed.reviewMode !== "suggesting" && (await runStructuredPaste(insert))) {
          return true;
        }
        await pasteRichRunsJson(JSON.stringify(structured.runs ?? []));
        return true;
      }
      await pasteRichRunsJson(internal);
      return true;
    }
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const structured = htmlToStructured(parsed.body);
    const said = (flattened: ReturnType<typeof structureFamilies>) => {
      const lost = externalPasteLossMessage({ flattened, pictures: Boolean(parsed.body.querySelector("img")) });
      if (lost) ed.setStatus(lost, "error");
      return true;
    };
    if (ed.reviewMode !== "suggesting" && structured) {
      const fragment = JSON.stringify(structured);
      const insert = (a: EditorClipboardPosition, f: EditorClipboardPosition) => ed.doc!.pasteExternalStructured(a.node, a.offset, f.node, f.offset, fragment);
      if (await runStructuredPaste(insert)) return said([]);
    }
    const runs = htmlToRuns(parsed.body);
    if (!runs.length) return false;
    await pasteRichRunsJson(JSON.stringify(runs));
    return said(structureFamilies(structured));
  }

  async function runStructuredPaste(insert: (anchor: EditorClipboardPosition, focus: EditorClipboardPosition) => EditResult) {
    if (!ed.doc || !ed.selection) return false;
    const { anchor, focus } = ed.selection;
    ed.breakTypingSession();
    let res: EditResult;
    try {
      res = insert(anchor, focus);
    } catch {
      return false;
    }
    const loss = pasteLossMessage(res.pasteLoss);
    await ed.applyEditResult(res);
    if (loss) ed.setStatus(loss, "error");
    return true;
  }

  async function paste(event: ClipboardEvent | null = null) {
    if (!ed.doc || !ed.selection) return;
    if (ed.reviewMode === "viewing") {
      if (event?.clipboardData) event.preventDefault();
      ed.blockMutationInViewing();
      return;
    }
    if (event?.clipboardData) {
      event.preventDefault();
      const imageItem = [...(event.clipboardData.items ?? [])].find(
        (it) => it.kind === "file" && it.type.startsWith("image/"),
      );
      if (imageItem) {
        const file = imageItem.getAsFile();
        if (file) await ed.insertImageFromBlob(file);
        return;
      }
      const html = event.clipboardData.getData("text/html");
      const plain = event.clipboardData.getData("text/plain");
      if (await pasteHtml(html)) {
        offerPasteOptions(plain);
        return;
      }
      await pasteText(plain);
      return;
    }
    try {
      let plain = "";
      try { plain = await navigator.clipboard.readText(); } catch { }
      if (navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (!item.types.includes("text/html")) continue;
          const html = await (await item.getType("text/html")).text();
          if (await pasteHtml(html)) {
            offerPasteOptions(plain);
            return;
          }
        }
        for (const item of items) {
          const imageType = item.types.find((type) => type.startsWith("image/"));
          if (!imageType) continue;
          await ed.insertImageFromBlob(await item.getType(imageType));
          return;
        }
      }
      if (plain) {
        await pasteText(plain);
        return;
      }
      ed.setStatus("There is nothing on the clipboard to paste here", "error");
    } catch (err) {
      console.warn("paste failed:", err);
      ed.setStatus("Clipboard paste was blocked by the browser", "error");
    }
  }

  async function pasteAsText() {
    if (!ed.doc || !ed.selection) return;
    if (ed.reviewMode === "viewing") {
      ed.blockMutationInViewing();
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        await pasteText(text);
        return;
      }
      ed.setStatus("There is no text on the clipboard to paste", "error");
    } catch (err) {
      console.warn("paste text failed:", err);
      ed.setStatus("Clipboard paste was blocked by the browser", "error");
    }
  }

  const scope = ed.scope;
  const pasteOptionsEl = (): HTMLElement | null => null;
  const pasteOptionsHidden = () => !pasteOptionsSlice.get(scope).shown;
  const pasteOptionsMenuHidden = () => !pasteOptionsSlice.get(scope).open;
  let pasteOptionsPlain: string | null = null;
  let pasteOptionsRuns: string | null = null;
  let pasteOptionsRevision: number | null = null;
  let lastRichPasteJson: string | null = null;

  function pasteOptionsShowing() {
    return !pasteOptionsHidden();
  }

  function hidePasteOptions() {
    expandPasteOptions(false);
    pasteOptionsSlice.set(scope, { shown: false });
    setDocsUi({ pasteOptions: null }, scope);
    pasteOptionsPlain = null;
    pasteOptionsRuns = null;
    pasteOptionsRevision = null;
  }

  function pasteOptionsStillOnTop() {
    return (
      pasteOptionsRevision !== null && !ed.revisionUnreadable && ed.currentRevision === pasteOptionsRevision
    );
  }
  function offerPasteOptions(plain: string) {
    const runsJson = lastRichPasteJson;
    lastRichPasteJson = null;
    if (!plain) return hidePasteOptions();
    pasteOptionsPlain = plain;
    pasteOptionsRuns = runsJson;
    pasteOptionsRevision = ed.revisionUnreadable ? null : ed.currentRevision;
    pasteOptionsSlice.set(scope, { mergeShown: !!runsJson });
    expandPasteOptions(false);
    pasteOptionsSlice.set(scope, { shown: true });
    requestAnimationFrame(positionPasteOptions);
  }

  function expandPasteOptions(open: boolean, _opts?: { focus?: boolean }) {
    pasteOptionsSlice.set(scope, { open });
  }
  function positionPasteOptions() {
    if (pasteOptionsHidden()) return;
    const caret = ed.pagesEl.querySelector(".overlay .caret");
    const vp = ed.viewportEl.getBoundingClientRect();
    let x = vp.left + 16;
    let y = vp.bottom - 48;
    if (caret) {
      const r = caret.getBoundingClientRect();
      x = r.right + 4;
      y = r.top;
    }
    x = Math.max(vp.left + 8, Math.min(x, vp.right - 160));
    y = Math.max(vp.top + 8, Math.min(y, vp.bottom - 48));
    setDocsUi(
      {
        pasteOptions: {
          x: Math.round(x),
          y: Math.round(y),
          onPick: (mode: string) => {
            if (mode === "text") void switchPasteToTextOnly();
            else if (mode === "merge") void switchPasteToMergeFormatting();
            else hidePasteOptions();
          },
        },
      },
      scope,
    );
  }
  async function switchPasteToTextOnly() {
    const text = pasteOptionsPlain;
    const onTop = pasteOptionsStillOnTop();
    hidePasteOptions();
    if (!text || !ed.doc) return;
    if (!onTop) return refusePasteOptions();
    if (ed.doc.canUndo) await ed.runEdit(() => ed.doc!.undo());
    await pasteText(text);
    ed.focusEditorSurface();
  }
  function refusePasteOptions() {
    ed.setStatus("The paste is no longer the most recent change; paste options can't be applied", "error");
    ed.focusEditorSurface();
  }

  async function switchPasteToMergeFormatting() {
    const runsJson = pasteOptionsRuns;
    const onTop = pasteOptionsStillOnTop();
    hidePasteOptions();
    if (!runsJson || !ed.doc) return;
    if (!onTop) return refusePasteOptions();
    let runs: unknown = null;
    try {
      runs = JSON.parse(runsJson);
    } catch {
    }
    if (!Array.isArray(runs)) return;
    const merged = (runs as EditorClipboardRun[]).map((run): EditorClipboardRun =>
      run.paragraphBreak
        ? { paragraphBreak: true }
        : {
            text: run.text,
            bold: run.bold,
            italic: run.italic,
            underline: run.underline,
            strike: run.strike,
            vertAlign: run.vertAlign,
          },
    );
    if (ed.doc.canUndo) await ed.runEdit(() => ed.doc!.undo());
    await pasteRichRunsJson(JSON.stringify(merged));
    ed.focusEditorSurface();
  }
  async function switchPasteToPicture() {
    const runsJson = pasteOptionsRuns;
    const text = pasteOptionsPlain;
    const onTop = pasteOptionsStillOnTop();
    hidePasteOptions();
    if ((!runsJson && !text) || !ed.doc) return;
    if (!onTop) return refusePasteOptions();
    let runs: unknown = null;
    try {
      runs = runsJson ? JSON.parse(runsJson) : null;
    } catch {
      runs = null;
    }
    await ed.objectInsert.pasteRunsAsPicture(Array.isArray(runs) ? (runs as EditorClipboardRun[]) : textToRuns(text!), {
      beforeInsert: async () => {
        if (ed.doc!.canUndo) await ed.runEdit(() => ed.doc!.undo());
      },
    });
  }
  const hooks = pasteOptionsHooks(scope);
  hooks.textOnly = () => void switchPasteToTextOnly();
  hooks.picture = () => void switchPasteToPicture();
  hooks.merge = () => void switchPasteToMergeFormatting();
  hooks.keepSource = () => {
    hidePasteOptions();
    ed.focusEditorSurface();
  };
  hooks.toggle = (event?: MouseEvent | KeyboardEvent | Event) =>
    expandPasteOptions(pasteOptionsMenuHidden(), { focus: (event as MouseEvent | undefined)?.detail === 0 });
  ed.viewportEl.addEventListener("scroll", hidePasteOptions, { passive: true });
  document.addEventListener("pointerdown", (e) => {
    if (!pasteOptionsHidden() && !pasteOptionsEl()?.contains(e.target as Node | null)) hidePasteOptions();
  }, { signal: editorSignal() });
  let ctrlAlone = false;
  document.addEventListener("keyup", (e) => {
    if (e.key === "Control" && ctrlAlone && !pasteOptionsHidden()) {
      expandPasteOptions(pasteOptionsMenuHidden(), { focus: true });
    }
    ctrlAlone = false;
  }, { capture: true, signal: editorSignal() });
  hooks.menuKeyDown = () => {};
  document.addEventListener("keydown", (e) => {
    ctrlAlone = e.key === "Control" && !e.shiftKey && !e.altKey && !e.metaKey;
    if (pasteOptionsHidden()) return;
    if (e.key === "Escape") {
      hidePasteOptions();
      ed.focusEditorSurface();
      return;
    }
    if (pasteOptionsEl()?.contains(e.target as Node | null)) return;
    const editingKey = [...e.key].length === 1
      || ["Backspace", "Delete", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key);
    if (editingKey && !e.metaKey && !e.ctrlKey && !e.altKey) hidePasteOptions();
  }, { capture: true, signal: editorSignal() });

  document.addEventListener("copy", (e) => {
    if (editorClipboardEvent(e) && ed.hasRange()) ed.copySelection(e);
  }, { signal: editorSignal() });
  document.addEventListener("cut", (e) => {
    if (editorClipboardEvent(e) && ed.hasRange()) cut(e);
  }, { signal: editorSignal() });
  document.addEventListener("paste", (e) => {
    if (editorClipboardEvent(e)) paste(e);
  }, { signal: editorSignal() });
  ed.pagesEl.addEventListener("focus", () => {
    if (modalIsOpen()) return;
    if (!ed.editorTextInputEl) return;
    if (document.activeElement === ed.editorTextInputEl) return;
    ed.editorTextInputEl?.focus({ preventScroll: true });
    ed.positionEditorTextInput();
  });

  return {
    commitComposedText, cut, editorTextInputEvent, hidePasteOptions, paste, pasteAsText,
    pasteOptionsShowing, pasteRichRunsJson, pasteText,
  };
}
