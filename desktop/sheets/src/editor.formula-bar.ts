// SPDX-License-Identifier: Apache-2.0

import { bodyEl, editorSignal } from "./domRoot";

export const DEFAULT_LINES = 3;
const MIN_LINES = 2;
const GRID_FLOOR_PX = 120;

export interface CaretPoint {
  x: number;
  top: number;
  bottom: number;
}

export interface FormulaBarSizerOptions {
  bar: HTMLElement;
  input: HTMLTextAreaElement;
  grip?: HTMLElement | null;
  button?: HTMLElement | null;
  workArea?: HTMLElement | null;
  onResize?: () => void;
}

export interface FormulaBarSizer {
  toggle: () => boolean;
  isExpanded: () => boolean;
  set: (on: boolean) => boolean;
}

interface DragState {
  id: number;
  y0: number;
  lh: number;
  from: number;
  max: number;
}

const MIRROR_STYLE_PROPS = [
  "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "lineHeight", "textIndent",
  "paddingTop", "paddingLeft", "paddingRight", "borderTopWidth", "borderLeftWidth", "borderRightWidth",
  "boxSizing", "wordBreak", "overflowWrap", "tabSize", "textTransform", "wordSpacing",
] as const;

function metrics(input: HTMLElement): { lh: number; pad: number } {
  const cs = getComputedStyle(input);
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4 || 18;
  const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
    + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  return { lh, pad };
}

export function caretPoint(
  el: HTMLElement | null | undefined,
  at?: number,
): CaretPoint | null {
  if (!el || el.tagName !== "TEXTAREA") return null;
  const ta = el as HTMLTextAreaElement;
  const pos = at ?? ta.selectionStart ?? 0;
  const cs = getComputedStyle(ta);
  const m = document.createElement("div");
  for (const p of MIRROR_STYLE_PROPS) m.style[p] = cs[p];
  m.style.position = "fixed";
  m.style.left = "0";
  m.style.top = "0";
  m.style.visibility = "hidden";
  m.style.pointerEvents = "none";
  m.style.boxSizing = "border-box";
  m.style.borderRightWidth = "0";
  m.style.width = ta.clientWidth + (parseFloat(cs.borderLeftWidth) || 0) + "px";
  m.style.whiteSpace = cs.whiteSpace === "pre" ? "pre" : "pre-wrap";
  m.textContent = ta.value.slice(0, pos);
  const mark = document.createElement("span");
  mark.textContent = "\u200b";
  m.appendChild(mark);
  bodyEl().appendChild(m);
  const r = ta.getBoundingClientRect();
  const lh = parseFloat(cs.lineHeight) || mark.offsetHeight;
  const top = r.top + mark.offsetTop - ta.scrollTop;
  const out: CaretPoint = { x: r.left + mark.offsetLeft - ta.scrollLeft, top, bottom: top + lh };
  m.remove();
  return out;
}

export function keepCaretInView(el: HTMLTextAreaElement | null | undefined): void {
  const c = caretPoint(el);
  if (!c || !el) return;
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const top = r.top + (parseFloat(cs.borderTopWidth) || 0);
  const bottom = top + el.clientHeight;
  if (c.top < top) el.scrollTop -= top - c.top;
  else if (c.bottom > bottom) el.scrollTop += c.bottom - bottom;
}

export function initFormulaBarSizer({ bar, input, grip: gripProp, button, workArea, onResize }: FormulaBarSizerOptions): FormulaBarSizer {
  let lines = DEFAULT_LINES;

  const grip = gripProp ?? bar.querySelector<HTMLElement>(".fx-resize");

  const isExpanded = (): boolean => bar.classList.contains("expanded");

  function maxLines(): number {
    const { lh, pad } = metrics(input);
    const host = bar.parentElement;
    if (!host) return 40;
    const hostH = host.getBoundingClientRect().height;
    const others = hostH - bar.getBoundingClientRect().height;
    const gridH = workArea ? workArea.getBoundingClientRect().height : 0;
    const fixed = others - gridH;
    const room = hostH - fixed - GRID_FLOOR_PX - (bar.offsetHeight - input.offsetHeight);
    return Math.max(MIN_LINES, Math.floor((room - pad) / lh));
  }

  function apply(n: number): void {
    const { lh, pad } = metrics(input);
    bar.style.setProperty("--misty-sheets-fx-box-h", `${Math.round(n * lh + pad)}px`);
  }

  function set(on: boolean): boolean {
    bar.classList.toggle("expanded", on);
    if (button) {
      button.setAttribute("aria-expanded", on ? "true" : "false");
      const label = on ? "Collapse the formula bar" : "Expand the formula bar";
      button.setAttribute("aria-label", label);
      button.title = `${label} (Ctrl+Shift+U)`;
    }
    if (on) apply(Math.min(lines, maxLines()));
    else {
      bar.style.removeProperty("--misty-sheets-fx-box-h");
      if (document.activeElement !== input) input.scrollTop = 0;
    }
    onResize?.();
    if (document.activeElement === input) keepCaretInView(input);
    return on;
  }

  let drag: DragState | null = null;
  if (grip) {
    grip.addEventListener("pointerdown", (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const { lh } = metrics(input);
      drag = {
        id: e.pointerId, y0: e.clientY, lh,
        from: isExpanded() ? Math.round((input.clientHeight - metrics(input).pad) / lh) : 1,
        max: maxLines(),
      };
      try { grip.setPointerCapture(e.pointerId); } catch { }
      bar.classList.add("fx-resizing");
    });
    grip.addEventListener("pointermove", (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const want = drag.from + Math.round((e.clientY - drag.y0) / drag.lh);
      if (want < MIN_LINES) {
        if (isExpanded()) set(false);
        return;
      }
      const n = Math.min(want, drag.max);
      lines = n;
      if (!isExpanded()) set(true);
      else { apply(n); onResize?.(); }
    });
    const end = (e: PointerEvent): void => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      bar.classList.remove("fx-resizing");
      try { grip.releasePointerCapture(e.pointerId); } catch { }
    };
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
    grip.addEventListener("dblclick", (e: MouseEvent) => { e.preventDefault(); set(!isExpanded()); });
  }

  window.addEventListener("resize", () => {
    if (!isExpanded()) return;
    apply(Math.min(lines, maxLines()));
    onResize?.();
  }, { signal: editorSignal() });

  return { toggle: () => set(!isExpanded()), isExpanded, set };
}
