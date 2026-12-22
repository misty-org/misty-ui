// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The toolbar that appears beside a selected image, shape, text box or chart.
//
// Google Docs puts exactly this under a selected image — the wrap modes as one
// row of icons, then the object's own actions — and Word's Layout Options flyout
// is the same control with a button in front of it. The bar offers "In line" as
// the first wrap mode for every top-level object, because an inserted picture is
// INLINE and the object every user meets first must not be the one without a
// wrap control (`setObjectAnchorKind` makes the conversion a real node rewrite).
//
// `docs/172` is the design. In short, what changed and why:
//
//   * PLACEMENT is the shared anchored-popover mechanism (`object_anchor.mjs`):
//     below the object, as Docs places its image toolbar, flipped above when
//     there is no room below, centred on the object and kept inside the page
//     view, clear of every grip, and hidden when the object is out of view. It
//     used to sit above the object, left-aligned, 1,220px wide over a 16px
//     picture, and pinned to the top of the view when the object scrolled up —
//     covering the heading the reader was looking at.
//   * It is ONE TOOLBAR (WAI-ARIA): one tab stop, arrow keys inside, Escape back
//     to where the keyboard was, and Alt+F10 to reach it from the document, the
//     chord editors with a contextual toolbar use (TinyMCE, CKEditor). It had no
//     role, no name and no keyboard path at all.
//   * It hides while a pointer gesture is in flight on the pages, as Word's and
//     Docs' do, so it never sits where the object used to be during a drag.
//   * Every control is an icon with its name on the tooltip AND the accessible
//     name, localised. A disabled control stays focusable (`aria-disabled`) so
//     its reason can be read; it does nothing when pressed.
//
// Its whole contact with the application is `io` — the state it renders, and the
// verbs it calls. It reads NOTHING from the document itself: the caller gathers
// the arrange state once per repaint (`objectPosition` is O(document) with one
// walk) and hands it in, so a bar render can never become a per-object query in
// a loop.
//
// Cost: O(controls) per render — a fixed ~20 nodes for ONE object; a scroll is
// one `objectFrame` read and one placement.
import { applyAnchoredPlacement, bindToolbarKeys, focusToolbarControl, suspendDuringPointerGesture, toolbarControls } from "./object_anchor";
import type { AnchorRect } from "./object_anchor";
import { GRIP_REACH } from "./object_guides";
// Own line (anti-conflict): the rotation grip's reach and the turned bounds.
import { ROTATE_GRIP_REACH, rotatedBounds } from "./object_rotate";
import { OBJECT_LABELS } from "./object_traversal";
import { WRAP_CHOICES, activeWrapChoice, wrapAvailability } from "./object_arrange";
import type { ObjectPositionRead } from "./object_arrange";
import { editorSignal } from "./dom_root";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import type { WasmDocument } from "../pkg/misty_docs_wasm";

/** The chord that moves the keyboard from the document into the bar. */
export const OBJECT_BAR_CHORD = { key: "F10", altKey: true };

/** Builds one bar action button (icon + label). `pointerdown` is prevented so
 *  clicking it never deselects the object. */
export function objectBarButton(icon: string, label: string, title: string, onClick: (event: MouseEvent) => void, danger = false): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `object-bar-btn${danger ? " danger" : ""}`;
  btn.title = title;
  btn.setAttribute("aria-label", title);
  const glyph = document.createElement("span");
  glyph.className = "ms";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = icon;
  btn.appendChild(glyph);
  const text = document.createElement("span");
  text.textContent = label;
  btn.appendChild(text);
  btn.addEventListener("pointerdown", (event) => event.preventDefault());
  btn.addEventListener("click", onClick);
  return btn;
}

/** Names the shared outline button for what it is on THIS object: Word calls a
 *  picture's outline its Picture Border, and the menu, the bar and the
 *  inspector must all say the same word (`docs/109` HF-254). */
function nameOutlineButton(btn: HTMLElement, kind: string, t: (key: string) => string): HTMLElement {
  const picture = kind === "image";
  const title = picture ? t("object.pictureBorder") : "Shape outline";
  btn.title = title;
  btn.setAttribute("aria-label", title);
  const label = btn.querySelector(".ms + span");
  if (label) label.textContent = picture ? t("object.pictureBorder.short") : "Outline";
  return btn;
}

/** The bar's accessible name for one object kind. */
function barLabel(kind: string, t: (key: string) => string): string {
  const key = `object.bar.${(OBJECT_LABELS as Record<string, string>)[kind] ? kind : "object"}`;
  return t(key);
}

/** Whether a keydown is the chord that enters the bar. */
export function isObjectBarChord(event: KeyboardEvent): boolean {
  return event.key === OBJECT_BAR_CHORD.key && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

/** One wrap mode in the bar's wrap row, as it shows. */
export interface ObjectBarWrapChoice {
  value: string;
  icon: string;
  name: string;
  pressed: boolean;
  disabled: boolean;
}

/** One of the bar's actions: a button it renders, or one of the caller's own buttons (`slot`), placed in turn. */
export type ObjectBarAction =
  | { kind: "slot"; slot: ObjectBarSlotName }
  | { kind: "button"; id: string; icon: string; name: string; danger: boolean; active: boolean };

export type ObjectBarSlotName = "position" | "arrange" | "rotate" | "fill" | "outline";

/** What the object bar renders (`ui/ObjectContextBar.tsx`). */
export const objectBarSlice = defineSlice("objectBar", () => ({
  label: null as string | null,
  kind: null as string | null,
  hint: null as string | null,
  wrapLabel: "",
  wrap: null as readonly ObjectBarWrapChoice[] | null,
  actions: [] as readonly ObjectBarAction[],
}));

const objectBarLocal = defineLocal("objectBar", () => ({
  slots: new Map<ObjectBarSlotName, HTMLElement>(),
  press: new Map<string, (event: MouseEvent) => void>(),
  setWrap: null as ((value: string) => void) | null,
}));

/** The caller's own button the bar shows under `name`, for the slot that places it. */
export function objectBarSlot(scope: DocsScope, name: ObjectBarSlotName): HTMLElement | null {
  return objectBarLocal(scope).slots.get(name) ?? null;
}

/** Runs the bar action `id`, as its button's click. */
export function pressObjectBarAction(scope: DocsScope, id: string, event: MouseEvent): void {
  objectBarLocal(scope).press.get(id)?.(event);
}

/** A wrap chip's press. */
export function pickObjectBarWrap(scope: DocsScope, choice: ObjectBarWrapChoice): void {
  if (choice.disabled) return;
  objectBarLocal(scope).setWrap?.(choice.value);
}

export interface ObjectBarSelection {
  mode: string;
  node: string;
  kind: string;
  canAltText?: boolean;
  canFill?: boolean;
  canStroke?: boolean;
  canCrop?: boolean;
  canResize?: boolean;
  canDelete?: boolean;
  canRotate?: boolean;
}

export interface ObjectBarArrangeState {
  read: ObjectPositionRead;
  wrap: string | null | undefined;
}

export interface ObjectBarPage {
  overlay?: HTMLElement | null;
}

export interface ObjectBarIo {
  t: (key: string) => string;
  doc(): WasmDocument | null;
  selection(): ObjectBarSelection | null;
  pages(): readonly ObjectBarPage[];
  scaleOf(page: ObjectBarPage): { rect: DOMRect; sx: number; sy: number };
  viewportRect(): AnchorRect;
  pagesElement?: () => Element | null;
  returnFocus?: () => void;
  setWrap(value: string): void;
  ensureInspector(): void;
  toggleInspector(open: boolean): void;
  inspectorOpen(): boolean;
  reflectInspector(): void;
  croppingNode(): string | null;
  arrangeState(): ObjectBarArrangeState | null;
  positionButton(): HTMLElement;
  arrangeButton(): HTMLElement;
  rotateButton(): HTMLElement;
  fillButton(): HTMLElement;
  outlineButton(): HTMLElement;
  reflectShapeSwatches(): void;
  openChartData: (event: MouseEvent) => void;
  openAltText: (event: MouseEvent) => void;
  enterCrop: (event: MouseEvent) => void;
  canChangePicture?: (selection: ObjectBarSelection) => boolean;
  changePicture: (event: MouseEvent) => void;
  deleteObject: (event: MouseEvent) => void;
}

export function createObjectBar(io: ObjectBarIo) {
  const scope = currentScope();
  const local = objectBarLocal(scope);
  local.setWrap = (value) => io.setWrap(value);
  let bound = false;
  /** Where the keyboard was when Alt+F10 brought it into the bar, so Escape can
   *  hand it back (WAI-ARIA: a toolbar entered by a shortcut returns focus). */
  let returnFocus: HTMLElement | null = null;
  const dir = () => (scope.html.dir === "rtl" ? "rtl" : "ltr");
  const barElement = () => elementOf<HTMLDivElement>(scope, "objectBar");

  /** The wrap row: in-line first, then Word's six wrapping modes.
   *
   *  Offered for every top-level object, disabled WITH THE REASON for a group's
   *  child (whose position its parent decides). Never hidden: a control that
   *  disappears cannot be told from a bug, and the reason is the whole point. */
  function wrapRow(state: ObjectBarArrangeState): ObjectBarWrapChoice[] {
    const availability = wrapAvailability(state.read);
    const active = activeWrapChoice(state.read, state.wrap);
    return WRAP_CHOICES.map((choice) => {
      const label = io.t(choice.key);
      // `aria-disabled`, not `disabled`: a disabled button cannot take focus,
      // so a keyboard user walking the toolbar could never reach the reason.
      const name = availability.available ? label : `${label} — ${io.t(availability.reasonKey as string)}`;
      return { value: choice.value, icon: choice.icon, name, pressed: choice.value === active, disabled: !availability.available };
    });
  }

  // Alt+F10 from the document puts the keyboard on the bar's first control.
  // Capture phase, so the editor's own keydown handling never sees the chord.
  window.addEventListener(
    "keydown",
    (event) => {
      const barEl = barElement();
      if (!isObjectBarChord(event) || !barEl || barEl.hidden) return;
      if (barEl.contains(document.activeElement)) return;
      event.preventDefault();
      event.stopPropagation();
      returnFocus = document.activeElement as HTMLElement | null;
      focusToolbarControl(barEl, toolbarControls(barEl)[0]);
    },
    { capture: true, signal: editorSignal() },
  );

  function ensureBar(): HTMLDivElement | null {
    const barEl = barElement();
    if (!barEl || bound) return barEl;
    bound = true;
    bindToolbarKeys(barEl, {
      dir,
      onEscape: () => {
        const target = returnFocus;
        returnFocus = null;
        if (target?.isConnected) target.focus();
        else io.returnFocus?.();
      },
    });
    suspendDuringPointerGesture(barEl, () => io.pagesElement?.() ?? elementOf(scope, "pages"), () => reposition());
    return barEl;
  }

  /** Shows/positions the bar beside the selected object. */
  function update() {
    io.ensureInspector();
    const barEl = ensureBar();
    if (!barEl) return;
    const selection = io.selection();
    if (!selection || selection.mode !== "selected") {
      barEl.hidden = true;
      io.toggleInspector(false);
      return;
    }
    const rect = io.doc()!.objectRect(selection.node); // [page, x, y, w, h]
    const page = rect.length >= 5 ? io.pages()[rect[0] - 1] : null;
    if (!page) {
      barEl.hidden = true;
      return;
    }
    // Rebuilding the controls must not drop the keyboard: a wrap chip pressed
    // with Enter re-renders the bar, and focus would fall to <body>.
    const focusedWrap = barEl.contains(document.activeElement) ? (document.activeElement as HTMLElement | null) : null;
    const focusKey = focusedWrap?.dataset.wrap ?? focusedWrap?.getAttribute("aria-label") ?? null;

    // While a crop is live the bar says what the black grips do.
    const cropping = io.croppingNode() === selection.node;
    const state = io.arrangeState();
    const hint = cropping ? io.t("object.cropHint") : null;
    const wrap = !cropping && state ? wrapRow(state) : null;

    const actions: ObjectBarAction[] = [];
    local.press.clear();
    local.slots.clear();
    const slot = (name: ObjectBarSlotName, element: HTMLElement) => {
      local.slots.set(name, element);
      actions.push({ kind: "slot", slot: name });
    };
    const button = (id: string, icon: string, name: string, onClick: (event: MouseEvent) => void, danger = false, active = false) => {
      local.press.set(id, onClick);
      actions.push({ kind: "button", id, icon, name, danger, active });
    };
    // Position / Arrange / Rotate are Word's Arrange group, on the object's own
    // bar because that is where Docs puts the same decisions. Their buttons are
    // module-level in the caller so their popovers stay registered across the
    // bar's re-renders — the same reason Fill and Outline are.
    if (state && !cropping) {
      slot("position", io.positionButton());
      slot("arrange", io.arrangeButton());
      slot("rotate", io.rotateButton());
    }
    if (selection.kind === "chart") {
      // Word's Chart Design ▸ Edit Data, on the bar because that is where Docs
      // puts a selected object's own actions.
      button("chartData", "table_chart", io.t("chart.editDataTitle"), io.openChartData);
    }
    if (selection.canAltText) {
      button("altText", "description", io.t("object.bar.altText"), io.openAltText);
    }
    // Word's Shape Format tab reduces to its two live controls; its Picture
    // Format tab's Picture Border is the outline half, on a picture.
    const formats = selection.kind === "shape" || selection.kind === "image";
    if (formats && (selection.canFill || selection.canStroke)) {
      if (selection.canFill && selection.kind === "shape") slot("fill", io.fillButton());
      if (selection.canStroke) slot("outline", nameOutlineButton(io.outlineButton(), selection.kind, io.t));
    }
    if (selection.canCrop) {
      // Crop is a picture-only operation; a text box has no source rectangle.
      button("crop", cropping ? "check" : "crop", io.t(cropping ? "object.bar.cropApply" : "object.bar.crop"), io.enterCrop, false, cropping);
    }
    // Word's Change Picture / Docs' Replace image (`docs/109` HF-252).
    if (!cropping && io.canChangePicture?.(selection)) {
      button("changePicture", "add_photo_alternate", io.t("object.changePicture"), io.changePicture);
    }
    if (selection.canResize) {
      button("properties", "tune", io.t("object.bar.properties"), () => io.toggleInspector(true));
    }
    if (selection.canDelete) {
      button("delete", "delete", io.t("object.bar.delete"), io.deleteObject, true);
    }
    commit(() =>
      objectBarSlice.set(scope, {
        label: barLabel(selection.kind, io.t),
        kind: selection.kind,
        hint,
        wrapLabel: io.t("object.wrap.label"),
        wrap,
        actions,
      }),
    );
    if (formats && (selection.canFill || selection.canStroke)) io.reflectShapeSwatches();
    // One tab stop: the first control, or the one the keyboard was on.
    const controls = toolbarControlsOf(barEl);
    const keep =
      focusKey &&
      controls.find((control) => control.dataset.wrap === focusKey || control.getAttribute("aria-label") === focusKey);
    for (const control of controls) control.tabIndex = -1;
    const stop = keep ?? controls[0];
    if (stop) stop.tabIndex = 0;
    reposition();
    if (keep && focusedWrap) keep.focus();
    // The panel is a live view of the selected object, so it is re-read here —
    // this runs on every repaint, which is what makes a drag-resize, a nudge and
    // a change of selection all show up in the fields (docs/104 HF-057).
    if (io.inspectorOpen()) io.reflectInspector();
  }

  /** All the bar's controls, visible or not yet laid out (the bar may still be
   *  hidden when the tab stop is assigned). */
  function toolbarControlsOf(el: HTMLElement): HTMLButtonElement[] {
    return [...el.querySelectorAll("button")];
  }

  /** Places the bar against the object it acts on, and takes it off screen when
   *  that object is not on screen.
   *
   *  The bar is body-level with fixed viewport coordinates, so nothing about a
   *  scroll moves it on its own (docs/104 HF-058). Separated from `update` so a
   *  scroll only re-measures; it never rebuilds the bar's contents. */
  function reposition() {
    const barEl = barElement();
    if (!barEl || !io.doc()) return;
    const selection = io.selection();
    // `objectFrame`, not `objectRect`: the same page-local rectangle plus the
    // angle, in the SAME one call. The angle must not be bought with
    // `arrangeState()` here — that is O(document) with two walks, and this runs
    // on every scroll and every window resize (`docs/107` §4).
    const frame: Int32Array | number[] = selection?.mode === "selected" ? io.doc()!.objectFrame?.(selection.node) ?? [] : [];
    const rect = frame.slice(0, 5);
    const page = rect.length >= 5 ? io.pages()[rect[0] - 1] : null;
    if (!page) {
      barEl.hidden = true;
      return;
    }
    const { rect: pageRect, sx, sy } = io.scaleOf(page);
    // The bar clears the object's TURNED outline, not its frame: a rotated
    // picture's corners stick out past the box the model stores.
    const turned = rotatedBounds({ x: rect[1], y: rect[2], w: rect[3], h: rect[4] }, (frame[5] ?? 0) / 1000);
    const left = pageRect.left + turned.x * sx;
    const top = pageRect.top + turned.y * sy;
    const anchor: AnchorRect = { left, top, right: left + turned.w * sx, bottom: top + turned.h * sy };
    applyAnchoredPlacement(barEl, anchor, io.viewportRect(), {
      prefer: "below",
      dir: dir(),
      // A rotatable object carries a grip ABOVE it, further out than any resize
      // grip reaches; a bar inside a grip's target means `elementFromPoint`
      // answers with the bar and the grip cannot be grabbed.
      clearance: { above: selection!.canRotate ? ROTATE_GRIP_REACH : GRIP_REACH, below: GRIP_REACH },
    });
  }

  return { update, reposition, element: barElement };
}
