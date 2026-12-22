// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, elementOf } from "./scope";

export interface PanelHomeHistoryEd {
  readonly doc: WasmDocument | null;
  runEdit(thunk: () => EditResult): Promise<boolean>;
}

export function installPanelHomeWiring() {
  const scope = currentScope();
  const fmtButtons = {
    bold: elementOf<HTMLButtonElement>(scope, "bold")!,
    italic: elementOf<HTMLButtonElement>(scope, "italic")!,
    underline: elementOf<HTMLButtonElement>(scope, "underline")!,
    strike: elementOf<HTMLButtonElement>(scope, "strike")!,
  };
  const alignBtns = {
    start: elementOf<HTMLButtonElement>(scope, "alignStart")!,
    center: elementOf<HTMLButtonElement>(scope, "alignCenter")!,
    end: elementOf<HTMLButtonElement>(scope, "alignEnd")!,
    justify: elementOf<HTMLButtonElement>(scope, "alignJustify")!,
  };
  const superBtn = elementOf<HTMLButtonElement>(scope, "superscript")!;
  const subBtn = elementOf<HTMLButtonElement>(scope, "subscript")!;
  const fontSizeSel = elementOf<HTMLInputElement>(scope, "fontSize")!;
  // Text-color and highlight swatch pickers (Q1): a split control — an "apply"
  // half that reapplies the last-used swatch, and a caret half that opens the
  // swatch menu. `textColorInput` is the hidden OS <input type=color> used only as
  // the "More colors…" custom fallback, never the primary control.
  const textColorCaret = elementOf<HTMLButtonElement>(scope, "textColor")!;
  const textColorApplyBtn = elementOf<HTMLButtonElement>(scope, "textColorApply")!;
  const textColorBar = elementOf<HTMLElement>(scope, "textColorBar")!;
  const textColorInput = elementOf<HTMLInputElement>(scope, "textColorCustom")!;
  const textColorMenu = elementOf<HTMLElement>(scope, "textColorMenu")!;
  const underlineMenuBtn = elementOf<HTMLButtonElement>(scope, "underlineMenuBtn")!;
  const underlineMenu = elementOf<HTMLElement>(scope, "underlineMenu")!;
  const underlineColorInput = elementOf<HTMLInputElement>(scope, "underlineColorCustom")!;
  const highlightCaret = elementOf<HTMLButtonElement>(scope, "highlight")!;
  const highlightApplyBtn = elementOf<HTMLButtonElement>(scope, "highlightApply")!;
  const highlightBar = elementOf<HTMLElement>(scope, "highlightBar")!;
  const highlightMenu = elementOf<HTMLElement>(scope, "highlightMenu")!;
  const clearFormattingBtn = elementOf<HTMLButtonElement>(scope, "clearFormatting")!;
  const formatPainterBtn = elementOf<HTMLButtonElement>(scope, "formatPainter")!;
  const spacingBtn = elementOf<HTMLButtonElement>(scope, "spacingBtn")!;
  const paraOptsBtn = elementOf<HTMLButtonElement>(scope, "paraOptsBtn")!;
  const undoBtn = elementOf<HTMLButtonElement>(scope, "undoBtn")!;
  const redoBtn = elementOf<HTMLButtonElement>(scope, "redoBtn")!;
  const indentDecBtn = elementOf<HTMLButtonElement>(scope, "indentDec")!;
  const indentIncBtn = elementOf<HTMLButtonElement>(scope, "indentInc")!;
  const bulletListBtn = elementOf<HTMLButtonElement>(scope, "bulletList")!;
  const numberedListBtn = elementOf<HTMLButtonElement>(scope, "numberedList")!;
  const bulletListMenuBtn = elementOf<HTMLButtonElement>(scope, "bulletListMenuBtn")!;
  const numberedListMenuBtn = elementOf<HTMLButtonElement>(scope, "numberedListMenuBtn")!;
  const bulletGalleryMenu = elementOf<HTMLElement>(scope, "bulletGalleryMenu")!;
  const numberGalleryMenu = elementOf<HTMLElement>(scope, "numberGalleryMenu")!;
  const checkListBtn = elementOf<HTMLButtonElement>(scope, "checkList")!;
  const restartListBtn = elementOf<HTMLButtonElement>(scope, "restartList")!;
  const continueListBtn = elementOf<HTMLButtonElement>(scope, "continueList")!;
  const fontFamilyBtn = elementOf<HTMLButtonElement>(scope, "fontFamily")!;
  const fontFamilyLabel = elementOf<HTMLElement>(scope, "fontFamilyLabel")!;
  const fontMenu = elementOf<HTMLElement>(scope, "fontMenu")!;
  const fontMenuInput = elementOf<HTMLInputElement>(scope, "fontMenuInput")!;
  const fontMenuList = elementOf<HTMLElement>(scope, "fontMenuList")!;
  const fontMenuEmpty = elementOf<HTMLElement>(scope, "fontMenuEmpty")!;
  const growFontBtn = elementOf<HTMLButtonElement>(scope, "growFont")!;
  const shrinkFontBtn = elementOf<HTMLButtonElement>(scope, "shrinkFont")!;
  const changeCaseBtn = elementOf<HTMLButtonElement>(scope, "changeCaseBtn")!;
  const changeCaseMenu = elementOf<HTMLElement>(scope, "changeCaseMenu")!;
  const runControls: (HTMLButtonElement | HTMLInputElement)[] = [
    superBtn,
    subBtn,
    fontSizeSel,
    textColorCaret,
    textColorApplyBtn,
    underlineMenuBtn,
    highlightCaret,
    highlightApplyBtn,
    fontFamilyBtn,
    growFontBtn,
    shrinkFontBtn,
    changeCaseBtn,
    clearFormattingBtn,
    formatPainterBtn,
  ];
  const paraControls: HTMLButtonElement[] = [
    ...Object.values(alignBtns),
    spacingBtn,
    paraOptsBtn,
    indentDecBtn,
    indentIncBtn,
    bulletListBtn,
    numberedListBtn,
    restartListBtn,
    continueListBtn,
  ];

  function wireHistory(ed: PanelHomeHistoryEd) {
    undoBtn.addEventListener("click", () => ed.runEdit(() => ed.doc!.undo()));
    redoBtn.addEventListener("click", () => ed.runEdit(() => ed.doc!.redo()));
  }

  return {
    fmtButtons, alignBtns, superBtn, subBtn, fontSizeSel, textColorCaret, textColorApplyBtn, textColorBar,
    textColorInput, textColorMenu, underlineMenuBtn, underlineMenu, underlineColorInput, highlightCaret,
    highlightApplyBtn, highlightBar, highlightMenu, clearFormattingBtn, formatPainterBtn, spacingBtn, paraOptsBtn,
    undoBtn, redoBtn, indentDecBtn, indentIncBtn, bulletListBtn, numberedListBtn, bulletListMenuBtn,
    numberedListMenuBtn, bulletGalleryMenu, numberGalleryMenu, checkListBtn, restartListBtn, continueListBtn,
    fontFamilyBtn, fontFamilyLabel, fontMenu, fontMenuInput, fontMenuList, fontMenuEmpty, growFontBtn,
    shrinkFontBtn, changeCaseBtn, changeCaseMenu, runControls, paraControls, wireHistory,
  };
}
