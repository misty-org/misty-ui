// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { autocorrectFor, hyperlinkFor, listTriggerFor } from "./inputRules";
import { stringIndexToByteOffset } from "./textRules";
import { createAutoCorrectTables } from "./autocorrectTable";
import type { AutoCorrectTables } from "./autocorrectTable";
import { spanLanguageAt } from "./languageSelection";
import type { LanguageSpan } from "./languageSelection";

export type AutoCorrectSwitch = "smartQuotes" | "lists" | "autocorrect" | "capitalise" | "capitaliseCells" | "dashes" | "hyperlinks";

interface SwitchSpec {
  pref: string;
  name: string;
  inherits?: string;
}

const SWITCHES: Record<AutoCorrectSwitch, SwitchSpec> = {
  smartQuotes: { pref: "misty-docs.smartQuotes", name: "autocorrect.smartQuotes" },
  lists: { pref: "misty-docs.autoFormatLists", name: "autocorrect.lists" },
  autocorrect: { pref: "misty-docs.autocorrect", name: "autocorrect.replace" },
  capitalise: { pref: "misty-docs.autoCapitalise", name: "autocorrect.capitalise", inherits: "misty-docs.autocorrect" },
  capitaliseCells: { pref: "misty-docs.autoCapitaliseCells", name: "autocorrect.capitaliseCells", inherits: "misty-docs.autoCapitalise" },
  dashes: { pref: "misty-docs.autoFormatDashes", name: "autocorrect.dashes", inherits: "misty-docs.autocorrect" },
  hyperlinks: { pref: "misty-docs.autoFormatHyperlink", name: "autocorrect.hyperlinks" },
};

const TRIGGERS = new Set([" ", "\t", ".", ",", ";", ":", "!", "?", ")"]);

const WORD_RULES: AutoCorrectSwitch[] = ["autocorrect", "capitalise", "capitaliseCells", "dashes", "hyperlinks"];

export interface AutoCorrectPoint {
  node: string;
  offset: number;
}

export interface AutoCorrectSelection {
  anchor: AutoCorrectPoint;
  focus: AutoCorrectPoint;
}

export interface AutoCorrectRunOptions {
  keepSelection: true;
}

export type AutoCorrectToggle = HTMLInputElement | null | undefined;

export interface AutoCorrectIo {
  readPref: (key: string) => string | null;
  writePref: (key: string, value: string | null) => void;
  getDoc: () => WasmDocument | null | undefined;
  getSelection: () => AutoCorrectSelection | null | undefined;
  editing: () => boolean;
  runEdit: (run: () => EditResult, options?: AutoCorrectRunOptions) => unknown;
  setStatus: (text: string) => void;
  reflect?: () => void;
  t: (key: string, params?: Readonly<Record<string, unknown>>) => string;
  defaultLanguage?: () => string | null | undefined;
  tables?: AutoCorrectTables;
  toggles?: Partial<Record<string, AutoCorrectToggle | AutoCorrectToggle[]>>;
}

interface PendingEdit {
  kind?: "list" | "hyperlink" | "autocorrect";
  run: () => EditResult;
  keepSelection?: boolean;
}

export interface AutoCorrect {
  enabled(key: string): boolean;
  switches(): AutoCorrectSwitch[];
  label(key: AutoCorrectSwitch): string;
  set(key: string, on: unknown): void;
  toggle(key: AutoCorrectSwitch): void;
  pending(typed: string): PendingEdit | null;
  tables: AutoCorrectTables;
  afterTyped(typed: string): Promise<boolean>;
  afterBreak(node: string, offset: number): Promise<boolean>;
  afterPaste(text: unknown): Promise<boolean>;
}

const isSwitch = (key: string): key is AutoCorrectSwitch => key in SWITCHES;

export function createAutoCorrect(io: AutoCorrectIo): AutoCorrect {
  const { t } = io;
  const tables = io.tables ?? createAutoCorrectTables(io);
  const state = {} as Record<AutoCorrectSwitch, boolean>;
  for (const [key, { pref, inherits }] of Object.entries(SWITCHES) as [AutoCorrectSwitch, SwitchSpec][]) {
    let stored = io.readPref(pref);
    for (let from = inherits; stored === null && from; ) {
      stored = io.readPref(from);
      from = Object.values(SWITCHES).find((s) => s.pref === from)?.inherits;
    }
    state[key] = stored !== "off";
  }

  const elementsFor = (key: string): HTMLInputElement[] =>
    [io.toggles?.[key]].flat().filter((element): element is HTMLInputElement => Boolean(element));

  function reflectToggles() {
    for (const key of Object.keys(SWITCHES) as AutoCorrectSwitch[]) {
      for (const element of elementsFor(key)) element.checked = state[key];
    }
  }

  function label(key: AutoCorrectSwitch) {
    return t("autocorrect.command", {
      name: t(SWITCHES[key].name),
      state: t(state[key] ? "autocorrect.stateOn" : "autocorrect.stateOff"),
    });
  }

  function set(key: string, on: unknown) {
    if (!isSwitch(key)) return;
    state[key] = Boolean(on);
    io.writePref(SWITCHES[key].pref, state[key] ? "on" : "off");
    io.setStatus(t(state[key] ? "autocorrect.statusOn" : "autocorrect.statusOff", { name: t(SWITCHES[key].name) }));
    reflectToggles();
    io.reflect?.();
  }

  for (const key of Object.keys(SWITCHES) as AutoCorrectSwitch[]) {
    for (const element of elementsFor(key)) element.addEventListener?.("change", () => set(key, element.checked));
  }
  reflectToggles();

  function languageAt(doc: WasmDocument, node: string, offset: number): string {
    let spans: LanguageSpan[] = [];
    try {
      spans = JSON.parse(doc.languageSpans?.(node) ?? "[]") as LanguageSpan[];
    } catch {
      spans = [];
    }
    return spanLanguageAt(spans, offset) || io.defaultLanguage?.() || "en";
  }

  function editFor(doc: WasmDocument, node: string, offset: number, typed: string, virtual: boolean): PendingEdit | null {
    const text = doc.copyText(node, 0, node, offset);
    if (stringIndexToByteOffset(text, text.length) !== offset) return null;
    const prefix = virtual ? `${text} ` : text;
    if (!virtual && state.lists && typed === " ") {
      const trigger = listTriggerFor(prefix);
      if (trigger && !doc.listStyleAt(node)) {
        const marker = stringIndexToByteOffset(trigger.marker, trigger.marker.length);
        return { kind: "list", run: () => doc.autoFormatList(node, marker, offset, trigger.kind) };
      }
    }
    if (state.hyperlinks && /\s/.test(prefix.at(-1) ?? "")) {
      const link = hyperlinkFor(prefix);
      if (link) {
        const start = stringIndexToByteOffset(prefix, link.start);
        const end = stringIndexToByteOffset(prefix, link.end);
        if (!doc.hyperlinkTouches?.(node, start, end)) {
          return {
            kind: "hyperlink",
            run: () => doc.autoFormatHyperlink(node, start, end, link.target),
            keepSelection: true,
          };
        }
      }
    }
    if (!state.autocorrect && !state.capitalise && !state.capitaliseCells && !state.dashes) return null;
    const language = languageAt(doc, node, offset);
    const firstWord = /^\s*\S+$/.test(prefix.slice(0, -1));
    const inCell = firstWord && Boolean(doc.inTable?.(node));
    const fix = autocorrectFor(prefix, {
      replace: state.autocorrect,
      dashes: state.dashes,
      capitalize: state.capitalise,
      capitalizeStart: inCell ? state.capitaliseCells : state.capitalise,
      table: tables.replacements(language),
      exceptions: tables.exceptions(language),
    });
    if (!fix) return null;
    const start = stringIndexToByteOffset(prefix, fix.start);
    let replacement = fix.replacement + prefix.slice(fix.end);
    if (virtual) replacement = replacement.slice(0, -1);
    return { kind: "autocorrect", run: () => doc.autoCorrect(node, start, node, offset, replacement), keepSelection: virtual };
  }

  function pending(typed: string): PendingEdit | null {
    if (!TRIGGERS.has(typed) || !io.editing()) return null;
    if (!state.lists && !WORD_RULES.some((key) => state[key])) return null;
    const doc = io.getDoc();
    const selection = io.getSelection();
    if (!doc || !selection) return null;
    const { anchor, focus } = selection;
    if (anchor.node !== focus.node || anchor.offset !== focus.offset) return null;
    return editFor(doc, focus.node, focus.offset, typed, false);
  }

  async function apply(edit: PendingEdit | null): Promise<boolean> {
    if (!edit) return false;
    await io.runEdit(edit.run, edit.keepSelection ? { keepSelection: true } : undefined);
    return true;
  }

  return {
    enabled: (key) => (state as Record<string, boolean>)[key] === true,
    switches: () => Object.keys(SWITCHES) as AutoCorrectSwitch[],
    label,
    set,
    toggle: (key) => set(key, !state[key]),
    pending,
    tables,
    afterTyped: async (typed) => apply(pending(typed)),
    async afterBreak(node, offset) {
      if (!io.editing() || !WORD_RULES.some((key) => state[key])) return false;
      const doc = io.getDoc();
      if (!doc || !node) return false;
      return apply(editFor(doc, node, offset, "\n", true));
    },
    async afterPaste(text) {
      const pasted = String(text ?? "").trim();
      if (!state.hyperlinks || !pasted || /\s/.test(pasted) || !io.editing()) return false;
      const doc = io.getDoc();
      const selection = io.getSelection();
      if (!doc || !selection) return false;
      const { anchor, focus } = selection;
      if (anchor.node !== focus.node || anchor.offset !== focus.offset) return false;
      const prefix = doc.copyText(focus.node, 0, focus.node, focus.offset);
      if (stringIndexToByteOffset(prefix, prefix.length) !== focus.offset || !prefix.endsWith(pasted)) return false;
      const link = hyperlinkFor(`${prefix} `);
      if (!link || link.end !== prefix.length || link.start !== prefix.length - pasted.length) return false;
      const start = stringIndexToByteOffset(prefix, link.start);
      if (doc.hyperlinkTouches?.(focus.node, start, focus.offset)) return false;
      return apply({ run: () => doc.autoFormatHyperlink(focus.node, start, focus.offset, link.target), keepSelection: true });
    },
  };
}
