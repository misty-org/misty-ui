// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Content controls: Word's Developer ▸ Controls, on the Insert band
// (`docs/109` RM-34; `docs/153` page.contentControls, shell.content-controls,
// shell.form-fields).
//
// THE SHAPE, FROM THE REFERENCES.
//
//   * Word: Developer ▸ Controls is seven insert buttons (Rich Text, Plain Text,
//     Picture, Check Box, Combo Box, Drop-Down List, Date Picker) and a
//     Properties button; right-clicking a control offers Remove Content Control
//     and Properties. A drop-down, combo box or date picker opens its chooser
//     from the control (Alt+Down from the keyboard); a picture control opens a
//     file chooser when clicked; typing over a control's placeholder replaces it.
//   * ONLYOFFICE: Insert ▸ Content Controls is ONE dropdown holding the same
//     kinds plus "Remove content control" and "Settings"
//     (`apps/documenteditor/main/app/view/Toolbar.js`, `btnContentControls`),
//     and its settings dialog carries a placeholder field Word's does not.
//
// So: one dropdown on the Insert band (ONLYOFFICE's economy, which the band's
// width needs), Word's seven kinds in Word's order, Word's Properties dialog
// with ONLYOFFICE's placeholder field, and Word's fill gestures. The two form
// commands — Protect form and Form roles — sit at the foot of the same
// dropdown, as ONLYOFFICE's Forms tab keeps them beside the fields.
//
// Everything that is a decision rather than a widget is in
// `content_control_model.mjs`, which a unit test drives in node.
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { t, activeLocale } from "./i18n";
import { defineModal } from "./modal";
import type { ModalOptions } from "./modal";
import { definePopover } from "./popover_manager";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import {
  CONTROL_KINDS,
  DATE_FORMATS,
  clickOpensChooser,
  dateInputFromIso,
  fillModeOf,
  formatWordDate,
  isoFromDateInput,
  propertiesPatch,
} from "./content_control_model";
import type { ContentControl, ControlItem } from "./content_control_model";

/** EMU per CSS pixel at 96 dpi. */
const EMU_PER_PX = 9525;
/** The widest a filled picture is placed: six inches, Word's body width. */
const MAX_PICTURE_EMU = 6 * 914400;
/** A new picture control's placeholder, 1.5 inches square. */
const PLACEHOLDER_EMU = 1371600;

/** The labels, read when a surface builds (after the catalogue lands). */
function kindLabel(row: { kind: string }): string {
  switch (row.kind) {
    case "richText":
      return t("controls.kind.richText");
    case "plainText":
      return t("controls.kind.plainText");
    case "picture":
      return t("controls.kind.picture");
    case "checkbox":
      return t("controls.kind.checkbox");
    case "comboBox":
      return t("controls.kind.comboBox");
    case "dropDownList":
      return t("controls.kind.dropDownList");
    default:
      return t("controls.kind.date");
  }
}

/** The prompt an empty control of `kind` is inserted holding. */
function placeholderFor(kind: string): string {
  if (kind === "comboBox" || kind === "dropDownList") return t("controls.placeholder.choose");
  if (kind === "date") return t("controls.placeholder.date");
  if (kind === "richText" || kind === "plainText") return t("controls.placeholder.text");
  return "";
}

/** A light placeholder picture, drawn once: Word's picture control shows a
 *  placeholder until a picture is chosen. */
async function placeholderPicture(): Promise<Uint8Array | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 144;
  canvas.height = 144;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#eef0f4";
    g.fillRect(0, 0, 144, 144);
    g.strokeStyle = "#9aa3b2";
    g.lineWidth = 4;
    g.strokeRect(2, 2, 140, 140);
    g.beginPath();
    g.moveTo(24, 112);
    g.lineTo(60, 64);
    g.lineTo(84, 92);
    g.lineTo(100, 76);
    g.lineTo(120, 112);
    g.closePath();
    g.fillStyle = "#9aa3b2";
    g.fill();
    g.beginPath();
    g.arc(100, 44, 12, 0, Math.PI * 2);
    g.fill();
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}

/** A chosen image file's bytes and size in EMU, scaled to fit the body. */
async function pictureFromFile(file: File): Promise<{ bytes: Uint8Array; width: number; height: number; mime: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let width = 1;
  let height = 1;
  try {
    const bitmap = await createImageBitmap(file);
    width = bitmap.width || 1;
    height = bitmap.height || 1;
    bitmap.close?.();
  } catch {
    // An image the browser cannot decode is still the engine's to refuse.
  }
  let w = width * EMU_PER_PX;
  let h = height * EMU_PER_PX;
  if (w > MAX_PICTURE_EMU) {
    h = Math.round((h * MAX_PICTURE_EMU) / w);
    w = MAX_PICTURE_EMU;
  }
  return { bytes, width: w, height: h, mime: file.type || "image/png" };
}

/** One list entry being edited in the Properties dialog; `key` names its row. */
export interface ControlItemDraft {
  key: number;
  display: string;
  value: string;
}

/** What the Content control properties dialog renders. */
export const controlPropsSlice = defineSlice("controlProps", () => ({
  kind: "",
  title: "",
  tag: "",
  useColor: false,
  color: "#3355c4",
  placeholderHidden: false,
  placeholder: "",
  placeholderEnabled: true,
  roles: [] as readonly string[],
  role: "",
  temporary: false,
  lockControl: false,
  lockContent: false,
  listHidden: true,
  items: [] as readonly ControlItemDraft[],
  dateHidden: true,
  dateFormat: "",
  datePreview: "",
}));

/** What the fill chooser renders: its heading, which part shows, the entries and which is chosen. */
export const controlFillSlice = defineSlice("controlFill", () => ({
  heading: "",
  listHidden: false,
  textRowHidden: true,
  dateRowHidden: true,
  options: [] as readonly string[],
  selected: -1,
  text: "",
  date: "",
}));

/** The Insert band's dropdown rows: each command's `disabled` and `title`, written when it opens. */
export const insertControlsMenuSlice = defineSlice("insertControlsMenu", () => ({
  rows: {} as Readonly<Record<string, { disabled: boolean; title: string }>>,
}));

/** What the three regions call back into, per document. */
export interface ContentControlsHandlers {
  applyProperties(): void;
  closeProperties(): void;
  addItem(): void;
  removeItem(key: number): void;
  setDateFormat(value: string): void;
  applyFill(): void;
  closeFill(): void;
  chooseOption(index: number, click: boolean): void;
  fillKeyDown(event: KeyboardEvent): void;
  pickedFile(input: HTMLInputElement): void;
  menuAction(command: string): void;
}

export const contentControlsLocal = defineLocal("contentControls", () => ({ handlers: null as ContentControlsHandlers | null }));

/**
 * Wires the content-control surfaces.
 *
 * @param {object} io
 * @param {() => object|null} io.getDoc
 * @param {() => {anchor: {node: string, offset: number}, focus: {node: string, offset: number}}|null} io.getSelection
 * @param {(node: string, start: number, end?: number) => void} io.select puts the selection there and shows it
 * @param {(thunk: () => unknown, options?: object) => Promise<boolean>} io.runEdit
 * @param {() => unknown} io.revision the document revision, which keys the caret cache
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @param {() => Array<{name: string, color: string}>} io.roles the form's roles
 * @param {() => void} io.protectForm toggles forms protection
 * @param {() => void} io.openRoles opens the roles dialog
 * @param {() => Element|null} io.fallbackFocus
 */
export interface ContentControlsPosition {
  node: string;
  offset: number;
}

export interface ContentControlsIo {
  getDoc(): WasmDocument | null;
  getSelection(): { anchor: ContentControlsPosition; focus: ContentControlsPosition } | null;
  select(node: string, start: number, end?: number): void;
  runEdit(thunk: () => EditResult | unknown, options?: object): Promise<boolean>;
  revision(): unknown;
  setStatus(text: string, kind?: string): void;
  roles(): ReadonlyArray<{ name: string; color?: string }>;
  protectForm(): void;
  openRoles(): void;
  fallbackFocus: ModalOptions["fallbackFocus"];
}

export function createContentControls(io: ContentControlsIo) {
  const scope: DocsScope = currentScope();
  const bandButton = () => elementOf(scope, "popover:insertControls:button");

  /** The control at the caret, cached per document revision and caret. */
  let cache: { key: string; control: ContentControl | null } = { key: "", control: null };
  function atCaret(): ContentControl | null {
    const doc = io.getDoc();
    const selection = io.getSelection();
    if (!doc || !selection || typeof doc.contentControlAt !== "function") return null;
    const { node, offset } = selection.focus;
    const key = `${io.revision()}:${node}:${offset}`;
    if (cache.key === key) return cache.control;
    let control: ContentControl | null = null;
    try {
      const json = doc.contentControlAt(node, offset);
      control = json ? (JSON.parse(json) as ContentControl) : null;
    } catch {
      control = null;
    }
    cache = { key, control };
    return control;
  }
  const forget = () => {
    cache = { key: "", control: null };
  };

  /** The one insert path: every surface runs this. */
  async function insert(kind: string): Promise<boolean> {
    const doc = io.getDoc();
    const selection = io.getSelection();
    if (!doc || !selection) {
      io.setStatus(t("command.needsDocument"), "error");
      return false;
    }
    const { anchor, focus } = selection;
    if (anchor.node !== focus.node) {
      io.setStatus(t("controls.oneParagraph"), "error");
      return false;
    }
    const start = Math.min(anchor.offset, focus.offset);
    const end = Math.max(anchor.offset, focus.offset);
    let picture: Uint8Array | null = null;
    if (kind === "picture") {
      picture = await placeholderPicture();
      if (!picture) {
        io.setStatus(t("controls.pictureFailed"), "error");
        return false;
      }
    }
    const landed = await io.runEdit(
      () =>
        kind === "picture"
          ? doc.insertPictureContentControl(anchor.node, end, picture!, PLACEHOLDER_EMU, PLACEHOLDER_EMU, "image/png")
          : doc.insertContentControl(anchor.node, start, end, kind, placeholderFor(kind)),
      { gate: true },
    );
    forget();
    if (landed) io.setStatus(t("controls.inserted"));
    return landed;
  }

  // ---- Properties ---------------------------------------------------------------
  let editing: ContentControl | null = null;
  let itemKey = 0;
  const propsModal = defineModal("controlProps", {
    initialFocus: () => elementOf(scope, "controlPropsTitle"),
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void applyProperties(),
  }, scope);

  function itemRow(item: ControlItem = { display: "", value: "" }): ControlItemDraft {
    itemKey += 1;
    return { key: itemKey, display: item.display ?? "", value: item.value ?? "" };
  }

  function datePreview(format: string): string {
    return t("controls.props.datePreview", {
      example: formatWordDate(new Date(), format || "M/d/yyyy", activeLocale()),
    });
  }

  function openProperties() {
    const control = atCaret();
    if (!control) {
      io.setStatus(t("controls.notInControl"), "error");
      return;
    }
    editing = control;
    const useColor = !!control.color && control.color !== "auto";
    const mode = fillModeOf(control);
    const dateFormat = control.dateFormat ?? "M/d/yyyy";
    commit(() =>
      controlPropsSlice.set(scope, {
        kind: kindLabel({ kind: control.kind }) ?? control.kind,
        title: control.title ?? "",
        tag: control.tag ?? "",
        useColor,
        color: useColor ? `#${control.color!.toLowerCase()}` : "#3355c4",
        placeholderHidden: !(mode === "text" || mode === "list" || mode === "combo" || mode === "date"),
        placeholder: control.showingPlaceholder ? control.text : "",
        placeholderEnabled: !!control.showingPlaceholder,
        temporary: !!control.temporary,
        lockControl: control.lock === "sdtLocked" || control.lock === "sdtContentLocked",
        lockContent: control.lock === "contentLocked" || control.lock === "sdtContentLocked",
        roles: io.roles().map((role) => role.name),
        role: control.role ?? "",
        listHidden: !(control.kind === "dropDownList" || control.kind === "comboBox"),
        items: (control.items ?? []).map((item) => itemRow(item)),
        dateHidden: control.kind !== "date",
        dateFormat,
        datePreview: datePreview(dateFormat),
      }),
    );
    propsModal.open();
  }

  async function applyProperties() {
    const control = editing;
    const doc = io.getDoc();
    if (!control || !doc) return;
    const fields = controlPropsSlice.get(scope);
    const items = fields.items.map((row) => ({ display: row.display, value: row.value }));
    const patch = propertiesPatch(control, {
      title: fields.title,
      tag: fields.tag,
      useColor: fields.useColor,
      color: fields.color,
      placeholder: fields.placeholderEnabled ? fields.placeholder : "",
      temporary: fields.temporary,
      lockControl: fields.lockControl,
      lockContent: fields.lockContent,
      role: fields.role,
      items,
      dateFormat: fields.dateFormat,
    });
    const landed = await io.runEdit(() => doc.setContentControlProperties(control.id, JSON.stringify(patch)), { gate: true });
    forget();
    if (landed) {
      propsModal.close("apply");
      io.setStatus(t("controls.propertiesApplied"));
    }
  }

  function removeItem(key: number) {
    const items = controlPropsSlice.get(scope).items;
    const at = items.findIndex((row) => row.key === key);
    const after = items[at + 1];
    commit(() => controlPropsSlice.set(scope, { items: items.filter((row) => row.key !== key) }));
    const next = (after ? elementOf(scope, `controlItemDisplay:${after.key}`) : null) ?? elementOf(scope, "controlPropsAddItem");
    next?.focus();
  }

  function addItem() {
    const row = itemRow();
    commit(() => controlPropsSlice.set(scope, (state) => ({ items: [...state.items, row] })));
    elementOf(scope, `controlItemDisplay:${row.key}`)?.focus();
  }

  async function remove() {
    const control = atCaret();
    const doc = io.getDoc();
    if (!control || !doc) {
      io.setStatus(t("controls.notInControl"), "error");
      return false;
    }
    const landed = await io.runEdit(() => doc.removeContentControl(control.id), { gate: true });
    forget();
    if (landed) io.setStatus(t("controls.removed"));
    return landed;
  }

  // ---- Filling --------------------------------------------------------------------
  let filling: ContentControl | null = null;
  const fillModal = defineModal("controlFill", {
    initialFocus: () => {
      const state = controlFillSlice.get(scope);
      return (
        (state.selected >= 0 ? elementOf(scope, `controlFillOption:${state.selected}`) : null) ??
        elementOf(scope, "controlFillOption:0") ??
        (state.dateRowHidden ? elementOf(scope, "controlFillText") : elementOf(scope, "controlFillDate"))
      );
    },
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void applyFill(),
  }, scope);

  async function pickedFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    const control = filling;
    input.value = "";
    const doc = io.getDoc();
    if (!file || !control || !doc) return;
    const picture = await pictureFromFile(file);
    const landed = await io.runEdit(
      () => doc.fillPictureContentControl(control.id, picture.bytes, picture.width, picture.height, picture.mime),
    );
    forget();
    if (landed) io.setStatus(t("controls.filled"));
  }

  function chooseOption(index: number) {
    const state = controlFillSlice.get(scope);
    const patch: { selected: number; text?: string } = { selected: index };
    if (filling?.kind === "comboBox" && index >= 0) patch.text = state.options[index] ?? "";
    controlFillSlice.set(scope, patch);
  }

  function fillKeyDown(event: KeyboardEvent) {
    const count = controlFillSlice.get(scope).options.length;
    const options = Array.from({ length: count }, (_, i) => elementOf(scope, `controlFillOption:${i}`));
    const index = options.indexOf(document.activeElement as HTMLElement);
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step || !options.length) return;
    event.preventDefault();
    const next = Math.min(options.length - 1, Math.max(0, index + step));
    chooseOption(next);
    options[next]?.focus();
  }

  /** Opens the chooser for `control` — the list, the date, or the file. */
  function openFillFor(control: ContentControl): boolean {
    const mode = fillModeOf(control);
    if (!control.fillable) {
      io.setStatus(t("controls.notFillable"), "error");
      return true;
    }
    if (mode === "picture") {
      filling = control;
      elementOf<HTMLInputElement>(scope, "controlFillPicker")?.click();
      return true;
    }
    if (mode !== "list" && mode !== "combo" && mode !== "date") return false;
    const entries = (control.items ?? []).filter((item) => item.value || item.display !== control.text || !control.showingPlaceholder);
    if (mode === "list" && !entries.length) {
      io.setStatus(t("controls.noEntries"), "error");
      return true;
    }
    filling = control;
    // Word's default entry is the prompt itself, with an empty value; it is what
    // the control shows before anything is chosen, not a choice.
    commit(() =>
      controlFillSlice.set(scope, {
        heading: control.title || kindLabel({ kind: control.kind }),
        listHidden: mode === "date",
        textRowHidden: mode !== "combo",
        dateRowHidden: mode !== "date",
        options: entries.map((item) => item.display),
        selected: entries.findIndex((item) => !control.showingPlaceholder && item.display === control.text),
        text: control.showingPlaceholder ? "" : control.text,
        date: dateInputFromIso(control.fullDate),
      }),
    );
    fillModal.open();
    return true;
  }

  async function applyFill() {
    const control = filling;
    const doc = io.getDoc();
    if (!control || !doc) return;
    const mode = fillModeOf(control);
    const state = controlFillSlice.get(scope);
    let value: { text: string; fullDate?: string } | null = null;
    if (mode === "date") {
      const iso = isoFromDateInput(state.date);
      if (!iso) {
        io.setStatus(t("controls.chooseDate"), "error");
        return;
      }
      value = { text: formatWordDate(new Date(iso), control.dateFormat || "M/d/yyyy", activeLocale()), fullDate: iso };
    } else {
      const option = state.selected >= 0 ? state.options[state.selected] : undefined;
      const text = mode === "combo" ? state.text.trim() : option ?? "";
      if (!text) {
        io.setStatus(t("controls.chooseItem"), "error");
        return;
      }
      value = { text };
    }
    const landed = await io.runEdit(() => doc.fillContentControl(control.id, JSON.stringify(value)));
    forget();
    if (landed) fillModal.close("apply");
  }

  /** Alt+Down and the menu's "Choose a value": the chooser for the control at
   *  the caret. Returns whether there was one to open. */
  function openFill() {
    const control = atCaret();
    if (!control) {
      io.setStatus(t("controls.notInControl"), "error");
      return false;
    }
    if (openFillFor(control)) return true;
    io.setStatus(t("controls.typeToFill"));
    return false;
  }

  /** A press inside a list, date or picture control opens its chooser, as in
   *  Word, after the caret has moved there. Returns whether it did. */
  function pressAt(anchor: ContentControlsPosition | null | undefined): boolean {
    const doc = io.getDoc();
    if (!doc || !anchor || typeof doc.contentControlAt !== "function") return false;
    let control: ContentControl | null = null;
    try {
      const json = doc.contentControlAt(anchor.node, anchor.offset);
      control = json ? (JSON.parse(json) as ContentControl) : null;
    } catch {
      control = null;
    }
    if (!control || control.scope !== "inline" || !clickOpensChooser(control)) return false;
    io.select(anchor.node, anchor.offset);
    return openFillFor(control);
  }

  /**
   * Typing over a control that is still showing its placeholder replaces the
   * placeholder, as in Word: the first keystroke becomes the content and the
   * placeholder flag is cleared, as one undoable step.
   *
   * Returns `false` SYNCHRONOUSLY when it does not take the keystroke, and
   * otherwise `true` or a Promise of `true`. The split is load-bearing: the
   * typing path reads the caret before it asks, so an `await` on the ordinary
   * "not in a placeholder" answer let every key in a burst capture the same
   * caret and then insert there in order, so "abcdefghij" typed over a selection
   * landed as "ajihgfedcb". Callers await only a truthy answer. O(1) when not
   * taken (`atCaret` is one engine lookup at the caret).
   */
  function typeIntoPlaceholder(text: string): boolean | Promise<boolean> {
    const control = atCaret();
    const doc = io.getDoc();
    if (!control || !doc || !control.showingPlaceholder || control.scope !== "inline") return false;
    const mode = fillModeOf(control);
    if (mode !== "text" && mode !== "combo" && mode !== "date") return false;
    if (!control.fillable) {
      io.setStatus(t("controls.notFillable"), "error");
      return true;
    }
    return io.runEdit(() => doc.fillContentControl(control.id, JSON.stringify({ text }))).then((landed) => {
      forget();
      if (landed) io.select(control.paragraph, control.start + new TextEncoder().encode(text).length);
      return true;
    });
  }

  // ---- The Insert band's dropdown -----------------------------------------------
  const MENU_COMMANDS = [...CONTROL_KINDS.map((row) => row.command), "controls.fill", "controls.properties", "controls.remove", "review.protectForm", "forms.roles"];
  const rowState = () => {
    const control = atCaret();
    const rows: Record<string, { disabled: boolean; title: string }> = {};
    for (const id of MENU_COMMANDS) {
      const needsControl = id === "controls.properties" || id === "controls.remove" || id === "controls.fill";
      const disabled = !io.getDoc() || (needsControl && !control);
      rows[id] = { disabled, title: disabled ? (io.getDoc() ? t("controls.notInControl") : t("command.needsDocument")) : "" };
    }
    insertControlsMenuSlice.set(scope, { rows });
  };
  const popover = definePopover("insertControls", rowState, {}, scope);
  const actions = new Map<string | undefined, () => unknown>([
    ...CONTROL_KINDS.map((row): [string, () => unknown] => [row.command, () => void insert(row.kind)]),
    ["controls.properties", openProperties],
    ["controls.remove", () => void remove()],
    ["controls.fill", openFill],
    ["review.protectForm", () => io.protectForm()],
    ["forms.roles", () => io.openRoles()],
  ]);
  function menuAction(command: string) {
    const action = actions.get(command);
    if (!action) return;
    popover.close();
    // A dialog opened from here records the band button as its opener, so
    // Escape comes back to it (the dialog contract); the caret is kept.
    bandButton()?.focus({ preventScroll: true });
    action();
  }

  contentControlsLocal(scope).handlers = {
    applyProperties: () => void applyProperties(),
    closeProperties: () => void propsModal.close("cancel"),
    addItem,
    removeItem,
    setDateFormat: (value) => controlPropsSlice.set(scope, { dateFormat: value, datePreview: datePreview(value) }),
    applyFill: () => void applyFill(),
    closeFill: () => void fillModal.close("cancel"),
    chooseOption: (index, click) => {
      chooseOption(index);
      if (click && fillModeOf(filling) === "list") void applyFill();
    },
    fillKeyDown,
    pickedFile: (input) => void pickedFile(input),
    menuAction,
  };

  return { atCaret, forget, insert, openProperties, remove, openFill, pressAt, typeIntoPlaceholder, kindLabel, bandButton };
}

/**
 * The content-control rows for `LAYOUT_SURFACE`: one per kind, and the three
 * that act on the control at the caret. `label` is a getter, read after the
 * catalogue lands (`break_commands.mjs` says why). The band button's click is
 * the dropdown's own, so every row is `ownsClick`.
 *
 * @param {() => ReturnType<typeof createContentControls>} controls
 */
export type ContentControls = ReturnType<typeof createContentControls>;

export function contentControlSurfaceRows(controls: () => ContentControls) {
  const band = () => [controls()?.bandButton()].filter((b): b is HTMLElement => Boolean(b));
  return [
    ...CONTROL_KINDS.map((row) => ({
      command: row.command,
      group: "Insert",
      get label() {
        return t("controls.insertCommand", { kind: kindLabel(row) });
      },
      kw: row.kw,
      buttons: band,
      requires: "caret",
      ownsClick: true,
      run: () => void controls().insert(row.kind),
    })),
    { command: "controls.properties", group: "Insert", get label() { return t("controls.propertiesCommand"); }, kw: "content control properties title tag lock placeholder list entries date format settings", buttons: () => [], requires: "control", run: () => controls().openProperties() },
    { command: "controls.remove", group: "Insert", get label() { return t("controls.removeCommand"); }, kw: "remove content control unwrap keep contents delete", buttons: () => [], requires: "control", run: () => void controls().remove() },
    { command: "controls.fill", group: "Insert", get label() { return t("controls.fillCommand"); }, kw: "choose value drop down list date picker picture fill form field select item", buttons: () => [], requires: "control", run: () => controls().openFill() },
  ];
}
