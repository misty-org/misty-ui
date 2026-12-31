// SPDX-License-Identifier: Apache-2.0

// File commands: rename, properties, Save As, Download a Copy, and Print — backed by `slidesUiSlice`.

import { register, run } from "./commands";
import { state, request, status, changed, type EngineResponse } from "./editor.core";
import { download } from "./editor.files";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";
import { noteUndoState } from "./editor.selection";
import { editorSignal } from "./domRoot";
import { chromeSlice, currentScope, surfaceOf } from "./scope";
import { slidesHost } from "./slidesHost";
import { isModalOpen, setSlidesUi, type DeckExtension, type DocumentInfo } from "./slidesUiStore";

export const DECK_TYPES: Record<DeckExtension, readonly [string, string]> = {
  pptx: ["PowerPoint Presentation", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  potx: ["PowerPoint Template", "application/vnd.openxmlformats-officedocument.presentationml.template"],
  ppsx: ["PowerPoint Show", "application/vnd.openxmlformats-officedocument.presentationml.slideshow"],
  pptm: ["PowerPoint Macro-Enabled Presentation", "application/vnd.ms-powerpoint.presentation.macroEnabled.12"],
  potm: ["PowerPoint Macro-Enabled Template", "application/vnd.ms-powerpoint.template.macroEnabled.12"],
  ppsm: ["PowerPoint Macro-Enabled Show", "application/vnd.ms-powerpoint.slideshow.macroEnabled.12"],
};

export function isDeckExtension(ext: string): ext is DeckExtension {
  return Object.hasOwn(DECK_TYPES, ext);
}

const MAX_NAME = 200;

export function extensionOf(name: string): DeckExtension | "" {
  const m = /\.([A-Za-z]{4})$/.exec(name || "");
  const ext = m ? m[1].toLowerCase() : "";
  return isDeckExtension(ext) ? ext : "";
}

export function stemOf(name: string): string {
  const ext = extensionOf(name);
  return ext ? name.slice(0, -(ext.length + 1)) : name;
}

function cleanName(typed: string): string {
  return String(typed || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/^[\s.]+|[\s.]+$/g, "")
    .slice(0, MAX_NAME);
}

export function rename(typed: string): string {
  const d = state.deck;
  if (!d) return "";
  const cleaned = cleanName(typed);
  if (!cleaned) return d.name;
  const ext = extensionOf(cleaned) || extensionOf(d.name) || "pptx";
  const name = `${stemOf(cleaned) || stemOf(d.name)}.${ext}`;
  d.name = name;
  chromeSlice.set(currentScope(), { docName: name });
  document.title = `${name} - Misty Slides`;
  status(`Renamed to ${name}`);
  changed();
  return name;
}

export function startRename(): void {
  if (!state.deck) return;
  setSlidesUi({ renaming: true });
}

export function finishRename(typed: string | null): void {
  setSlidesUi({ renaming: false });
  if (typed !== null) rename(typed);
  surfaceOf().stage?.focus({ preventScroll: true });
}

export const PROPERTY_FIELDS: ReadonlyArray<readonly [string, string, string]> = [
  ["title", "Title", "Add a title"],
  ["tags", "Tags", "Add a tag"],
  ["comments", "Comments", "Add comments"],
  ["categories", "Categories", "Add a category"],
  ["subject", "Subject", "Specify the subject"],
  ["company", "Company", "Specify the company"],
  ["manager", "Manager", "Specify the manager"],
  ["author", "Author", "Add an author"],
];

function fileCall(fn: string, args: unknown[]): Promise<EngineResponse> {
  return request({ op: "file", fn, args }, { priority: 6 });
}

async function readInfo(): Promise<DocumentInfo> {
  const r = await fileCall("document_info", []);
  return JSON.parse(String(r.value ?? "{}")) as DocumentInfo;
}

async function commitField(key: string, value: string): Promise<boolean> {
  try {
    const r = await fileCall("set_document_property", [key, value]);
    if (r.value) {
      status(`${PROPERTY_FIELDS.find((f) => f[0] === key)?.[1] || "Property"} changed`);
      if (r.undo) noteUndoState(r.undo);
    }
    return true;
  } catch (e: unknown) {
    errorDialog("That property could not be changed.", e instanceof Error ? e.message : String(e));
    return false;
  }
}

async function advancedProperties(): Promise<void> {
  if (!state.deck) return;
  const deckName = state.deck.name;
  let info: DocumentInfo;
  try { info = await readInfo(); } catch (e: unknown) { errorDialog("The properties could not be read.", e instanceof Error ? e.message : String(e)); return; }
  openModal({
    kind: "properties",
    deckName,
    info,
    onCommitField: commitField,
    onRefresh: readInfo,
    onSetCustom: async (name, code, value) => {
      try {
        const r = await fileCall("set_custom_property", [name, code, value]);
        if (r.value && r.undo) noteUndoState(r.undo);
        return { ok: Boolean(r.value) };
      } catch {
        return { ok: false, error: !name.trim() ? "Type a name first." : "Invalid value for the selected type." };
      }
    },
    onRemoveCustom: async (name) => {
      try {
        const r = await fileCall("remove_custom_property", [name]);
        if (r.value && r.undo) noteUndoState(r.undo);
        return { ok: Boolean(r.value) };
      } catch (e: unknown) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
      }
    },
  });
}

let saving = false;

async function saveAs(): Promise<void> {
  if (!state.deck || saving) return;
  const deckName = state.deck.name;
  let format: string = extensionOf(deckName) || "pptx";
  try { format = (await readInfo()).format || format; } catch { /* the name's */ }
  const macros = format.endsWith("m");
  const offered: DeckExtension[] = macros ? ["pptx", "potx", "ppsx", "pptm", "potm", "ppsm"] : ["pptx", "potx", "ppsx"];
  const curExt = extensionOf(deckName);
  const initialExt: DeckExtension = curExt && offered.includes(curExt) ? curExt : "pptx";
  openModal({
    kind: "saveAs",
    deckName,
    macros,
    offered,
    initialExt,
    onSave: (stemTyped, ext) => {
      const stem = cleanName(stemOf(stemTyped)) || stemOf(state.deck?.name || deckName);
      closeModal();
      void saveAsType(`${stem}.${ext}`, ext, macros && !ext.endsWith("m"));
    },
  });
}

async function saveAsType(name: string, ext: DeckExtension, dropMacros: boolean, viaHost = false): Promise<void> {
  saving = true;
  status("Saving…");
  try {
    const r = await request({ op: "save-as", ext, dropMacros }, { priority: 5 });
    if (!r.bytes) throw new Error("no bytes returned");
    const bytes = new Uint8Array(r.bytes);
    const hostSave = viaHost ? slidesHost()?.save : undefined;
    if (hostSave) {
      await hostSave({ bytes, name, mimeType: DECK_TYPES[ext][1], format: ext });
      status(`Saved: ${name}`);
    } else {
      const written = await download(bytes, name, DECK_TYPES[ext][1]);
      if (written === null) { status("Save As cancelled"); return; }
      rename(name);
      status(`Saved: ${written}`);
    }
  } catch (e: unknown) {
    status("Save As failed");
    errorDialog("Misty Slides could not save the presentation as that type.", e instanceof Error ? e.message : String(e));
  } finally {
    saving = false;
    changed();
  }
}

async function downloadCopy(): Promise<void> {
  if (!state.deck || saving) return;
  saving = true;
  status("Downloading a copy…");
  try {
    const ext = extensionOf(state.deck.name) || "pptx";
    const r = await request({ op: "save-as", ext, dropMacros: false }, { priority: 5 });
    if (!r.bytes) throw new Error("no bytes returned");
    const written = await download(new Uint8Array(r.bytes), state.deck.name, DECK_TYPES[ext][1]);
    status(written === null ? "Download cancelled" : `Downloaded a copy: ${written}`);
  } catch (e: unknown) {
    status("Download failed");
    errorDialog("Misty Slides could not make a copy.", e instanceof Error ? e.message : String(e));
  } finally {
    saving = false;
    changed();
  }
}

const PRINT_WIDTH_PX = 1600;
let printing = false;

async function print(): Promise<void> {
  if (!state.deck || printing) return;
  printing = true;
  changed();
  const urls: string[] = [];
  try {
    let hidden: unknown[] = [];
    try {
      const hr = await request({ op: "build", fn: "hidden_slides", args: [] }, { priority: 5 });
      hidden = Array.isArray(hr.value) ? hr.value : [];
    } catch { hidden = []; }
    for (let i = 0; i < state.deck.count; i++) {
      if (hidden[i]) continue;
      status(`Preparing slide ${i + 1} of ${state.deck.count} to print…`);
      const r = await request({ op: "png", index: i, width: PRINT_WIDTH_PX }, { priority: 5 });
      if (!r.png) continue;
      urls.push(URL.createObjectURL(new Blob([r.png], { type: "image/png" })));
    }
    setSlidesUi({ printUrls: urls });
    await new Promise((r) => setTimeout(r, 80));
    status("Printing");
    const done = () => {
      setSlidesUi({ printUrls: [] });
      for (const u of urls) URL.revokeObjectURL(u);
      status("Ready");
    };
    window.addEventListener("afterprint", done, { once: true, signal: editorSignal() });
    window.print();
  } catch (e: unknown) {
    for (const u of urls) URL.revokeObjectURL(u);
    setSlidesUi({ printUrls: [] });
    status("Print failed");
    errorDialog("Misty Slides could not prepare the slides to print.", e instanceof Error ? e.message : String(e));
  } finally {
    printing = false;
    changed();
  }
}

export function registerFileCommands(): void {
  const has = () => !!state.deck;
  register("file.save", {
    label: "Save",
    shortcut: "Ctrl+S",
    enabled: () => has() && !saving,
    run: () => {
      if (!state.deck) return;
      const ext = extensionOf(state.deck.name) || "pptx";
      void saveAsType(state.deck.name, ext, false, true);
    },
  });
  register("file.rename", { label: "Rename", enabled: has, run: startRename });
  register("file.save-as", { label: "Save As", shortcut: "F12", enabled: () => has() && !saving, run: () => { void saveAs(); } });
  register("file.save-copy", { label: "Download a Copy", enabled: () => has() && !saving, run: () => { void downloadCopy(); } });
  register("file.properties", { label: "Properties", enabled: has, run: () => { void advancedProperties(); } });
  register("file.print", { label: "Print", shortcut: "Ctrl+P", enabled: () => has() && !printing, run: () => { void print(); } });
}

export function initFile(): void {
  saving = false;
  printing = false;
  const signal = editorSignal();
  document.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (isModalOpen()) return;
    if (e.key === "F12" && !mod && !e.altKey) { e.preventDefault(); run("file.save-as"); }
    else if (mod && !e.altKey && !e.shiftKey && (e.key === "p" || e.key === "P")) { e.preventDefault(); run("file.print"); }
  }, { signal });
}
