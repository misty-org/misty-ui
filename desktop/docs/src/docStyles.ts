// SPDX-License-Identifier: Apache-2.0

// Pure paragraph style tracking, style CRUD, and discard confirmation helpers
// for Compact-only Misty Docs.

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { defineLocal, defineSlice, useSlice, type DocsScope } from "./scope";
import { styleDisplayName } from "./styleNames";
import { setDocsUi } from "./docsUiStore";

const RECOMMENDED_STYLES: readonly string[] = [
  "Normal",
  "Heading 1",
  "Heading 2",
  "Heading 3",
  "Title",
  "Subtitle",
  "Quote",
];

interface CaretContextInput {
  story?: string;
  inTable?: boolean;
  listKind?: string;
}

function caretContexts(_input: CaretContextInput): string[] {
  return [];
}

function offeredStyleNames(opts: {
  recommended: string[];
  inUse: Set<string>;
  defined: Set<string>;
  active: string;
  contexts: string[];
}): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (name: string) => {
    if (name && !seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  };
  if (opts.active) add(opts.active);
  for (const s of opts.recommended) add(s);
  for (const s of opts.inUse) add(s);
  return out;
}

function styleMenuGroups(opts: {
  suggested: string[];
  defined: Set<string>;
  query: string;
}): { suggested: string[]; rest: string[] } {
  const q = opts.query.trim().toLowerCase();
  const match = (s: string) => !q || s.toLowerCase().includes(q);
  const suggested = opts.suggested.filter(match);
  const sugSet = new Set(suggested);
  const rest = [...opts.defined].filter((s) => !sugSet.has(s) && match(s));
  return { suggested, rest };
}

export interface StylesMenuGroup {
  heading: string | null;
  names: string[];
}

export const stylesMenuSlice = defineSlice("stylesMenu", () => ({
  active: "",
  synced: false,
  query: "",
  groups: [] as StylesMenuGroup[],
  empty: true,
  generation: 0,
}));

export const docStylesHooks = defineLocal("docStylesHooks", () => ({
  chooseStyle: null as ((name: string) => void) | null,
  searchStyles: null as ((query: string) => void) | null,
}));

export function useStylesTrigger(): { activeStyle: string; placeholder: boolean; label: string; text: string } | null {
  const { active, synced } = useSlice(stylesMenuSlice, (state) => state);
  if (!synced) return null;
  const label = active ? styleDisplayName(active) : "Style";
  return {
    activeStyle: active,
    placeholder: !active,
    label: active ? `Paragraph style: ${label}` : "Paragraph style",
    text: label,
  };
}

export interface DocStylesEd {
  scope: DocsScope;
  doc: WasmDocument | null;
  selection: { focus: { node: string; offset: number } } | null;
  runningEditBand: unknown;
  currentName: string;
  runToolbarEdit(
    thunk: (a: string, b: number, c: string, d: number) => EditResult,
    opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean },
  ): Promise<unknown>;
  focusEditorSurface(): void;
  documentIsDirty(): boolean;
  populateStyles(): void;
  updateToolbar(): void;
  setStatus(text: string, kind?: string): void;
}

export interface ConfirmModalOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  note?: string;
  icon?: string;
  danger?: boolean;
}

export function createDocStyles(ed: DocStylesEd) {
  const scope = ed.scope;
  const hooks = docStylesHooks(scope);
  const stylesInUse = new Set<string>();
  let activeParagraphStyle = "";
  let definedStyles = new Set<string>();
  let recommendedHere: string[] = [];

  hooks.chooseStyle = (name) => {
    void ed.runToolbarEdit((a, b, c, d) => ed.doc!.setParagraphStyle(a, b, c, d, name), { paragraphLevel: true });
    ed.focusEditorSurface();
  };
  hooks.searchStyles = (query) => renderStylesGallery(query);

  function caretStyleContext(): CaretContextInput {
    const node = ed.selection?.focus?.node;
    if (!ed.doc || !node) return {};
    let story = "body";
    if (ed.runningEditBand === "header" || ed.runningEditBand === "footer") story = ed.runningEditBand;
    let inTable = false;
    let listKind = "";
    try {
      inTable = ed.doc.inTable(node);
      listKind = ed.doc.listStyleAt(node) || "";
    } catch {}
    return { story, inTable, listKind };
  }

  function offeredStyles() {
    return offeredStyleNames({
      recommended: recommendedHere,
      inUse: stylesInUse,
      defined: definedStyles,
      active: activeParagraphStyle,
      contexts: caretContexts(caretStyleContext()),
    });
  }

  function renderStylesGallery(query?: string) {
    if (query !== undefined) stylesMenuSlice.set(scope, { query });
    const { suggested, rest } = styleMenuGroups({
      suggested: offeredStyles(),
      defined: definedStyles,
      query: stylesMenuSlice.get(scope).query,
    });
    const groups: StylesMenuGroup[] = [];
    if (suggested.length) groups.push({ heading: rest.length ? "Suggested" : null, names: suggested });
    if (rest.length) groups.push({ heading: suggested.length ? "All styles" : null, names: rest });
    stylesMenuSlice.set(scope, { groups, empty: suggested.length + rest.length === 0 });
  }

  function buildStylesGallery(styles: string[]) {
    definedStyles = new Set(styles);
    const byName = new Map(styles.map((s) => [s.toLowerCase(), s] as const));
    recommendedHere = RECOMMENDED_STYLES.map((s) => byName.get(s.toLowerCase())).filter(Boolean) as string[];
    for (const name of [...stylesInUse]) if (!definedStyles.has(name)) stylesInUse.delete(name);
    stylesMenuSlice.set(scope, (state) => ({ query: "", generation: state.generation + 1 }));
    renderStylesGallery();
    syncStylesGalleryActive();
  }

  function syncStylesGalleryActive() {
    stylesMenuSlice.set(scope, { active: activeParagraphStyle, synced: true });
  }

  function reflectParagraphStyle(name: string | null | undefined) {
    activeParagraphStyle = name || "";
    if (activeParagraphStyle) stylesInUse.add(activeParagraphStyle);
    renderStylesGallery();
    syncStylesGalleryActive();
  }

  function confirmModal(options: ConfirmModalOptions): Promise<boolean> {
    return new Promise((resolve) => {
      setDocsUi(
        {
          modal: {
            kind: "confirm",
            title: options.title,
            message: options.message,
            confirmLabel: options.confirmLabel ?? "OK",
            cancelLabel: options.cancelLabel ?? "Cancel",
            note: options.note,
            danger: options.danger,
            onResolve: (ok: boolean) => {
              setDocsUi({ modal: null }, scope);
              ed.focusEditorSurface();
              resolve(ok);
            },
          },
        },
        scope,
      );
    });
  }

  async function confirmDiscardIfEdited(): Promise<boolean> {
    if (!ed.documentIsDirty()) return true;
    return confirmModal({
      title: "Discard unsaved changes?",
      message: `Opening another file replaces “${ed.currentName || "this document"}”. Your edits have not been saved and there is no copy of them anywhere else.`,
      confirmLabel: "Discard and open",
      cancelLabel: "Keep editing",
      note: "Save the .docx first to keep your work.",
      danger: true,
    });
  }

  function currentParagraphStyleName(): string {
    if (!ed.doc || !ed.selection) return "";
    try {
      return ed.doc.paragraphStyleAt(ed.selection.focus.node) || "";
    } catch {
      return "";
    }
  }

  async function updateStyleFromSelection(name: string) {
    if (!ed.doc || !name) return;
    await ed.runToolbarEdit((a, b, c, d) => ed.doc!.updateStyleFromSelection(a, b, c, d, name));
    ed.populateStyles();
    ed.updateToolbar();
    ed.setStatus(`Updated “${styleDisplayName(name)}” to match the selection`);
  }

  async function createStyleFromSelection() {
    if (!ed.doc || !ed.selection) return;
    const name = await new Promise<string | null>((resolve) => {
      setDocsUi(
        {
          modal: {
            kind: "prompt",
            title: "Create style from selection",
            label: "Style name",
            initial: "",
            confirmLabel: "Create",
            onResolve: (val: string | null) => {
              setDocsUi({ modal: null }, scope);
              ed.focusEditorSurface();
              resolve(val);
            },
          },
        },
        scope,
      );
    });
    if (!name) return;
    const exists = ed.doc.listStyles().some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists) {
      ed.setStatus(`A style named “${name}” already exists`, "error");
      return;
    }
    await ed.runToolbarEdit((a, b, c, d) => ed.doc!.createStyleFromSelection(a, b, c, d, name));
    ed.populateStyles();
    ed.updateToolbar();
    ed.setStatus(`Created style “${name}”`);
  }

  return {
    buildStylesGallery,
    confirmDiscardIfEdited,
    confirmModal,
    createStyleFromSelection,
    currentParagraphStyleName,
    reflectParagraphStyle,
    renderStylesGallery,
    syncStylesGalleryActive,
    updateStyleFromSelection,
  };
}
