// SPDX-License-Identifier: Apache-2.0

import { refusalSentence } from "./protectionRefusals";
import { handleCropKey, objectNudge } from "./objectKeys";
import type { CropKeyIo } from "./objectKeys";
import { capabilityRefusal } from "./objectRefusal";
import { lineDeletionDirection, navigationDirection, wordDeletionDirection } from "./keyboard";
import type { NavigationDirection } from "./keyboard";
import { t } from "./i18n";
import { orderedSelectionEnds } from "./caretNavigation";
import { smartQuoteForTyped } from "./textRules";
import { typeArmedCharacter } from "./fontAdvanced";
import type { PendingFormat } from "./fontAdvanced";
import { cellContentsSelection } from "./tableTab";
import { storyBoundary } from "./editorSelectionCommands";
import { exitEmptyListItem } from "./listEnter";
import type { ListEnterEd } from "./listEnter";
import type { ObjectSelection } from "./editorObjects";
import { editorSignal } from "./domRoot";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface KeyboardPosition {
  node: string;
  offset: number;
}

export interface KeyboardSelection {
  anchor: KeyboardPosition;
  focus: KeyboardPosition;
}

export type KeyboardRangeEdit = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

export interface EditorKeyboardEd {
  doc: WasmDocument | null;
  selection: KeyboardSelection | null;
  pendingFormat: PendingFormat | null;
  composingText: unknown;
  objectSelection: ObjectSelection | null;
  objectCropSession: unknown;
  objectMoveDrag: unknown;
  runningEditBand: unknown;
  reviewMode: string;
  readonly EDITOR_KEYBOARD_PLATFORM: string;
  readonly cropKeyIo: CropKeyIo;
  readonly objectTextDrag: { cancel(): boolean };
  readonly keyboardObjectMove: { onKey(event: KeyboardEvent): boolean };
  readonly objectResize: { active(): boolean; cancel(): void };
  readonly objectRotate: { active(): boolean; cancel(): void };
  readonly contentControls: {
    atCaret(): unknown;
    openFill(): void;
    typeIntoPlaceholder(key: string): boolean | Promise<boolean>;
  };
  readonly tableRange: {
    get(): unknown;
    extendByStep(dir: NavigationDirection): boolean;
    announce(): void;
    clear(): void;
  };
  readonly autoCorrect: {
    enabled(name: string): boolean;
    afterBreak(node: string, offset: number): unknown;
    afterTyped(text: string): unknown;
  };
  isInteractiveChromeTarget(target: EventTarget | null): boolean;
  eventTargetsEditor(event: Event): boolean;
  cancelObjectMove(): void;
  exitRunningEdit(): void;
  climbOutOfGroup(): boolean;
  clearObjectStatus(): void;
  drawSelection(): void;
  enterObjectEditMode(): void;
  traverseObjects(step: number): void;
  deleteSelectedObject(): void;
  nudgeSelectedObject(nudge: NonNullable<ReturnType<typeof objectNudge>>): void;
  setStatus(text: string, kind?: string): void;
  hasRange(): boolean | null;
  toggleFormCheckboxAt(node: string, offset: number): boolean;
  syncSelectionToCellRange(): void;
  navToPosition(position: KeyboardPosition, extend: boolean): void;
  navByViewport(dir: NavigationDirection, extend: boolean): void;
  navCaret(dir: NavigationDirection, extend: boolean): void;
  runEdit(edit: () => EditResult, options?: { gate?: boolean; text?: boolean; typing?: boolean }): Promise<unknown>;
  runToolbarEdit(edit: KeyboardRangeEdit, options?: { paragraphLevel?: boolean }): unknown;
  suggestAcrossParagraphs(start: KeyboardPosition, end: KeyboardPosition, text: string | null): Promise<unknown>;
  focusEditorSurface(): void;
  scrollCaretIntoView(): void;
  breakTypingSession(): void;
  insertLineBreakAtSelection(): Promise<unknown>;
  typingSessionForKey(): number;
}

export function createKeyboard(ed: EditorKeyboardEd) {
  document.addEventListener(
    "keydown",
    async (e) => {
      if (!ed.doc) return;
      if (ed.isInteractiveChromeTarget(e.target) || !ed.eventTargetsEditor(e)) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key;

      if (ed.composingText || e.isComposing || key === "Process") return;

      if (key === "Escape" && ed.objectTextDrag.cancel()) return void e.preventDefault();
      if (ed.keyboardObjectMove.onKey(e)) return;
      if ((ed.objectResize.active() || ed.objectRotate.active() || ed.objectMoveDrag) && key === "Escape") {
        e.preventDefault();
        ed.objectResize.cancel();
      ed.objectRotate.cancel();
        ed.cancelObjectMove();
        return;
      }
      if (ed.objectCropSession && handleCropKey(e, ed.cropKeyIo)) return;
      if (ed.runningEditBand && key === "Escape") {
        e.preventDefault();
        ed.exitRunningEdit();
        return;
      }
      if (ed.objectSelection) {
        if (key === "Escape") {
          e.preventDefault();
          if (ed.objectSelection.mode === "editing") {
            ed.objectSelection = { ...ed.objectSelection, mode: "selected" };
          } else if (!ed.climbOutOfGroup()) {
            ed.objectSelection = null;
          }
          ed.clearObjectStatus();
          ed.drawSelection();
          return;
        }
        if (ed.objectSelection.mode === "selected") {
          if (key === "Enter") {
            e.preventDefault();
            ed.enterObjectEditMode();
            return;
          }
          if (key === "Tab" && !mod) {
            e.preventDefault();
            ed.traverseObjects(e.shiftKey ? -1 : 1);
            return;
          }
          if (key === "Delete" || key === "Backspace") {
            e.preventDefault();
            if (ed.objectSelection.canDelete) ed.deleteSelectedObject();
            else ed.setStatus(capabilityRefusal(ed.objectSelection as { capabilityReasons?: Record<string, string> }, "canDelete", refusalSentence), "error");
            return;
          }
          const nudge = objectNudge(e);
          if (nudge && ed.objectSelection.canMove) {
            e.preventDefault();
            ed.nudgeSelectedObject(nudge);
            return;
          }
          if ([...key].length === 1 && !mod) {
            if (ed.objectSelection.anchored) return void e.preventDefault();
            ed.objectSelection = null;
            ed.drawSelection();
          }
        }
      }

      if (key === "ArrowDown" && e.altKey && !e.ctrlKey && !e.metaKey && ed.selection && ed.contentControls.atCaret()) {
        e.preventDefault();
        ed.contentControls.openFill();
        return;
      }
      if (key === " " && !e.ctrlKey && !e.metaKey && !e.altKey && !ed.hasRange() && ed.selection) {
        if (ed.toggleFormCheckboxAt(ed.selection.focus.node, ed.selection.focus.offset)) {
          e.preventDefault();
          return;
        }
      }

      if (!ed.selection) return;

      const navDir = navigationDirection(e, ed.EDITOR_KEYBOARD_PLATFORM);
      if (navDir && e.shiftKey && ed.tableRange.get() && ed.tableRange.extendByStep(navDir)) {
        e.preventDefault();
        ed.syncSelectionToCellRange();
        ed.tableRange.announce();
        return;
      }
      if (navDir === "docStart" || navDir === "docEnd") {
        e.preventDefault();
        const scope = { runningOpen: !!ed.runningEditBand };
        ed.navToPosition(storyBoundary(ed.doc, ed.selection.focus.node, scope, navDir === "docEnd"), e.shiftKey);
        return;
      }
      if (navDir === "pageUp" || navDir === "pageDown") {
        e.preventDefault();
        ed.navByViewport(navDir, e.shiftKey);
        return;
      }
      if (navDir) {
        e.preventDefault();
        ed.navCaret(navDir, e.shiftKey);
        return;
      }

      if (key === "Tab") {
        e.preventDefault();
        ed.pendingFormat = null;
        if (ed.doc.inTable(ed.selection.focus.node)) {
          const from = ed.selection.focus.node;
          let target: KeyboardPosition | null = null;
          try {
            target = ed.doc.moveTableCell(from, !e.shiftKey);
          } catch {
            if (e.shiftKey) ed.setStatus(t("table.atFirstCell"));
            else if (await ed.runEdit(() => ed.doc!.insertRow(from, true), { gate: true })) ed.setStatus(t("table.rowAppended"));
          }
          const cellContents = target && cellContentsSelection(ed.doc, target);
          if (cellContents) {
            ed.tableRange.clear();
            ed.selection = cellContents;
            ed.drawSelection();
            ed.focusEditorSurface();
            ed.scrollCaretIntoView();
          } else if (target) ed.navToPosition(target, false);
          return;
        }
        const [start] = orderedSelectionEnds(ed.selection, ed.doc);
        const listKind = ed.doc.listStyleAt(ed.selection.focus.node);
        const manyParagraphs = ed.selection.anchor.node !== ed.selection.focus.node;
        const atItemStart = !!listKind && start.offset === 0;
        if (!e.shiftKey && !manyParagraphs && !atItemStart) {
          if (ed.reviewMode === "suggesting") {
            ed.setStatus(t("editing.tabNotTrackable"), "error");
            return;
          }
          const { anchor, focus } = ed.selection;
          await ed.runEdit(() => ed.doc!.insertTab(anchor.node, anchor.offset, focus.node, focus.offset), { text: true });
          return;
        }
        if (ed.reviewMode === "suggesting") {
          ed.setStatus("Indent and list structure changes cannot be tracked yet; switch to Editing", "error");
          return;
        }
        if (listKind) {
          await ed.runEdit(() =>
            ed.doc!.adjustListLevel(
              ed.selection!.anchor.node,
              ed.selection!.anchor.offset,
              ed.selection!.focus.node,
              ed.selection!.focus.offset,
              e.shiftKey ? -1 : 1,
            ),
          );
        } else {
          await ed.runToolbarEdit((a, b, c, d) => ed.doc!.adjustIndent(a, b, c, d, e.shiftKey ? -360 : 360), { paragraphLevel: true });
        }
        return;
      }

      const { anchor, focus } = ed.selection;
      const range = ed.hasRange();
      const wordDelete = wordDeletionDirection(e, ed.EDITOR_KEYBOARD_PLATFORM);

      if (wordDelete) {
        e.preventDefault();
        if (ed.reviewMode === "suggesting") {
          const start = range
            ? (anchor.offset <= focus.offset ? anchor : focus)
            : wordDelete === "backward"
              ? (() => { const c = ed.doc!.moveCaret(focus.node, focus.offset, "wordLeft"); const p = { node: c.node, offset: c.offset }; c.free(); return p; })()
              : focus;
          const end = range
            ? (anchor.offset <= focus.offset ? focus : anchor)
            : wordDelete === "forward"
              ? (() => { const c = ed.doc!.moveCaret(focus.node, focus.offset, "wordRight"); const p = { node: c.node, offset: c.offset }; c.free(); return p; })()
              : focus;
          if (start.node === end.node && start.offset < end.offset) {
            await ed.runEdit(() => ed.doc!.suggestDelete(start.node, start.offset, end.offset, undefined, new Date().toISOString()));
          } else if (start.node !== end.node) {
            await ed.suggestAcrossParagraphs(start, end, null);
          }
          return;
        }
        await ed.runEdit(() =>
          range
            ? ed.doc!.deleteSelection(anchor.node, anchor.offset, focus.node, focus.offset)
            : wordDelete === "backward"
              ? ed.doc!.deleteWordBackward(focus.node, focus.offset)
              : ed.doc!.deleteWordForward(focus.node, focus.offset),
        );
        return;
      }

      const lineDelete = lineDeletionDirection(e, ed.EDITOR_KEYBOARD_PLATFORM);
      if (lineDelete) {
        e.preventDefault();
        const boundary = range
          ? null
          : (() => {
              const c = ed.doc!.moveCaret(focus.node, focus.offset, lineDelete === "backward" ? "lineStart" : "lineEnd");
              const p = { node: c.node, offset: c.offset };
              c.free();
              return p;
            })();
        const start = range
          ? (anchor.offset <= focus.offset ? anchor : focus)
          : lineDelete === "backward" ? boundary! : focus;
        const end = range
          ? (anchor.offset <= focus.offset ? focus : anchor)
          : lineDelete === "backward" ? focus : boundary!;
        if (ed.reviewMode === "suggesting") {
          if (start.node === end.node && start.offset < end.offset) {
            await ed.runEdit(() => ed.doc!.suggestDelete(start.node, start.offset, end.offset, undefined, new Date().toISOString()));
          } else if (start.node !== end.node) {
            await ed.suggestAcrossParagraphs(start, end, null);
          }
          return;
        }
        if (!(start.node === end.node && start.offset === end.offset)) {
          await ed.runEdit(() => ed.doc!.deleteSelection(start.node, start.offset, end.node, end.offset));
        }
        return;
      }

      if (mod) {
        ed.breakTypingSession();
        return;
      }

      if (key === "Backspace") {
        e.preventDefault();
        if (!range && focus.offset === 0) {
          const listKind = ed.doc.listStyleAt(focus.node);
          if (listKind) {
            const level = ed.doc.listLevelAt?.(focus.node) ?? 0;
            await ed.runToolbarEdit((a, b, c, d) =>
              level > 0
                ? ed.doc!.adjustListLevel(a, b, c, d, -1)
                : ed.doc!.toggleList(a, b, c, d, listKind), { paragraphLevel: true });
            return;
          }
        }
        if (ed.reviewMode === "suggesting") {
          const start = range ? (anchor.offset <= focus.offset ? anchor : focus) : (() => { const c = ed.doc!.moveCaret(focus.node, focus.offset, "left"); const p = { node: c.node, offset: c.offset }; c.free(); return p; })();
          const end = range ? (anchor.offset <= focus.offset ? focus : anchor) : focus;
          if (start.node === end.node && start.offset < end.offset) {
            await ed.runEdit(() => ed.doc!.suggestDelete(start.node, start.offset, end.offset, undefined, new Date().toISOString()));
            return;
          }
          if (!range && start.node !== end.node) {
            try {
              await ed.runEdit(() => ed.doc!.suggestDeleteParagraphMark(start.node, undefined, new Date().toISOString()));
            } catch (error) {
              ed.setStatus(String((error as Error | null)?.message ?? error), "error");
            }
            return;
          }
          if (start.node !== end.node) await ed.suggestAcrossParagraphs(start, end, null);
          return;
        }
        await ed.runEdit(() => range ? ed.doc!.deleteSelection(anchor.node, anchor.offset, focus.node, focus.offset) : ed.doc!.deleteBackward(focus.node, focus.offset), { text: true });
        return;
      }
      if (key === "Delete") {
        e.preventDefault();
        if (ed.reviewMode === "suggesting") {
          const start = range ? (anchor.offset <= focus.offset ? anchor : focus) : focus;
          const end = range ? (anchor.offset <= focus.offset ? focus : anchor) : (() => { const c = ed.doc!.moveCaret(focus.node, focus.offset, "right"); const p = { node: c.node, offset: c.offset }; c.free(); return p; })();
          if (start.node === end.node && start.offset < end.offset) {
            await ed.runEdit(() => ed.doc!.suggestDelete(start.node, start.offset, end.offset, undefined, new Date().toISOString()));
            return;
          }
          if (!range && start.node !== end.node) {
            try {
              await ed.runEdit(() => ed.doc!.suggestDeleteParagraphMark(start.node, undefined, new Date().toISOString()));
            } catch (error) {
              ed.setStatus(String((error as Error | null)?.message ?? error), "error");
            }
            return;
          }
          if (start.node !== end.node) await ed.suggestAcrossParagraphs(start, end, null);
          return;
        }
        await ed.runEdit(() => range ? ed.doc!.deleteSelection(anchor.node, anchor.offset, focus.node, focus.offset) : ed.doc!.deleteForward(focus.node, focus.offset), { text: true });
        return;
      }
      if (key === "Enter") {
        e.preventDefault();
        if (e.shiftKey && !mod) {
          await ed.insertLineBreakAtSelection();
          return;
        }
        if (ed.reviewMode === "suggesting") {
          if (range) {
            const [s, e] = orderedSelectionEnds(ed.selection, ed.doc);
            const ok = s.node === e.node
              ? await ed.runEdit(() => ed.doc!.suggestDelete(s.node, s.offset, e.offset, undefined, new Date().toISOString())).then(() => true)
              : await ed.suggestAcrossParagraphs(s, e, null);
            if (!ok) return;
          }
          const at = ed.selection?.focus ?? focus;
          try {
            await ed.runEdit(() => ed.doc!.suggestSplit(at.node, at.offset, undefined, new Date().toISOString()));
          } catch (error) {
            ed.setStatus(String((error as Error | null)?.message ?? error), "error");
          }
          return;
        }
        if (!range && (await exitEmptyListItem(ed as ListEnterEd))) return;
        const landed = await ed.runEdit(() =>
          ed.doc!.insertPlainTextAs(
            anchor.node,
            anchor.offset,
            focus.node,
            focus.offset,
            "\n",
            "paragraphBreak",
          ),
        );
        if (landed && !range) await ed.autoCorrect.afterBreak(focus.node, focus.offset);
        return;
      }
      if ([...key].length === 1) {
        e.preventDefault();
        const placeholder = !ed.hasRange() && ed.contentControls.typeIntoPlaceholder(key);
        if (placeholder) {
          await placeholder;
          return;
        }
        const session = ed.typingSessionForKey();
        const quoteNode = range ? (anchor.offset <= focus.offset ? anchor.node : focus.node) : focus.node;
        const quoteOffset = range ? Math.min(anchor.offset, focus.offset) : focus.offset;
        const typed = smartQuoteForTyped(key, {
          enabled: ed.autoCorrect.enabled("smartQuotes"),
          offset: quoteOffset,
          readPrefix: () => ed.doc!.copyText(quoteNode, 0, quoteNode, quoteOffset),
        });
        if (range) {
          ed.pendingFormat = null;
          if (ed.reviewMode === "suggesting" && anchor.node !== focus.node) {
            const [s, e] = orderedSelectionEnds(ed.selection, ed.doc);
            await ed.suggestAcrossParagraphs(s, e, typed);
            return;
          }
          await ed.runEdit(
            () => ed.reviewMode === "suggesting"
              ? ed.doc!.suggestReplace(
                anchor.node,
                Math.min(anchor.offset, focus.offset),
                Math.max(anchor.offset, focus.offset),
                typed,
                undefined,
                new Date().toISOString(),
                session,
              )
              : ed.doc!.typeText(anchor.node, anchor.offset, focus.node, focus.offset, typed, session),
            { typing: true },
          );
        } else if (ed.pendingFormat) {
          const pf = ed.pendingFormat;
          const armedUnderline = pf.underlineStyle != null || pf.underlineColor != null;
          await ed.runEdit(
            () => pf.character || (armedUnderline && ed.reviewMode === "suggesting") ? typeArmedCharacter(ed.doc!, focus, typed, pf, session, ed.reviewMode) : ed.reviewMode === "suggesting"
              ? ed.doc!.suggestStyledInsert(
                focus.node,
                focus.offset,
                typed,
                pf.bold,
                pf.italic,
                pf.underline,
                pf.strike,
                pf.sizeHalfPoints,
                pf.color,
                pf.highlight,
                pf.vertAlign,
                pf.font,
                undefined,
                new Date().toISOString(),
                session,
              )
              : (pf.underlineStyle != null || pf.underlineColor != null)
                ? ed.doc!.typeStyledTextWithUnderline(
                    focus.node,
                    focus.offset,
                    typed,
                    pf.bold,
                    pf.italic,
                    pf.underline,
                    pf.strike,
                    pf.sizeHalfPoints,
                    pf.color,
                    pf.highlight,
                    pf.vertAlign,
                    pf.font,
                    session,
                    pf.underlineStyle,
                    pf.underlineColor,
                  )
                : ed.doc!.typeStyledText(
                    focus.node,
                    focus.offset,
                    typed,
                    pf.bold,
                    pf.italic,
                    pf.underline,
                    pf.strike,
                    pf.sizeHalfPoints,
                    pf.color,
                    pf.highlight,
                    pf.vertAlign,
                    pf.font,
                    session,
                  ),
            { typing: true },
          );
        } else {
          await ed.runEdit(
            () => ed.reviewMode === "suggesting"
              ? ed.doc!.suggestInsert(
                focus.node,
                focus.offset,
                typed,
                undefined,
                new Date().toISOString(),
                session,
              )
              : ed.doc!.typeText(focus.node, focus.offset, focus.node, focus.offset, typed, session),
            { typing: true },
          );
        }
        if (!range) await ed.autoCorrect.afterTyped(typed);
      }
    },
    { signal: editorSignal() },
  );
}
