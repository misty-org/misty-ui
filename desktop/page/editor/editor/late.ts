// SPDX-License-Identifier: Apache-2.0

import { addDays, datePickStore, isoDate } from "./inline";
import { ensureBlockIdAt } from "./blockId";
import { getExtensionField, pasteRulesPlugin, type Editor, type PasteRule } from "@tiptap/core";
import { Link } from "@tiptap/extension-link";
import { dropCursor } from "@tiptap/pm/dropcursor";
import { gapCursor } from "@tiptap/pm/gapcursor";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import Suggestion from "@tiptap/suggestion";
import { LINK_OPTIONS } from "./link";
import { suggestRender, suggestStore, type SuggestState } from "./suggest";
import type { Editor as CoreEditor, Range } from "@tiptap/core";
import { insertKey } from "./insert/controller";

interface InsertRun {
  run(editor: CoreEditor, range: Range): void;
}

export interface MentionItem {
  id: string;
  label: string;
  color: string;
  avatar?: string;
  initials?: string;
  second?: string;
  note?: string;
  dup?: boolean;
  warn?: string;
  date?: string;
  pick?: boolean;
}

const prefixOf = (q: string, word: string) => q.length > 0 && word.startsWith(q);

export function dateItems(query: string, now = new Date()): MentionItem[] {
  const q = query.trim().toLowerCase();
  const out: MentionItem[] = [];
  if (!q || prefixOf(q, "today")) out.push({ id: "date:today", label: "Today", color: "", date: isoDate(now) });
  if (!q || prefixOf(q, "tomorrow")) out.push({ id: "date:tomorrow", label: "Tomorrow", color: "", date: isoDate(addDays(now, 1)) });
  if (!q || prefixOf(q, "date") || prefixOf(q, "pick")) out.push({ id: "date:pick", label: "Pick a date…", color: "", date: isoDate(now), pick: true });
  return out;
}

export function linkPlugins(editor: Editor): Plugin[] {
  const type = editor.schema.marks.link;
  if (!type) return [];
  const ext = Link.configure(LINK_OPTIONS);
  const ctx = { name: "link", options: ext.options, storage: {}, editor, type, parent: undefined };
  const pm = getExtensionField<(() => Plugin[]) | undefined>(ext, "addProseMirrorPlugins", ctx)?.() ?? [];
  const plugins = pm.filter((p) => !(p as unknown as { key: string }).key.startsWith("handleClickLink$"));
  const rules = getExtensionField<(() => PasteRule[]) | undefined>(ext, "addPasteRules", ctx)?.() ?? [];
  if (rules.length) plugins.push(...pasteRulesPlugin({ editor, rules }));
  return plugins;
}

function keepOpen(plugin: Plugin, key: PluginKey, kind: SuggestState["kind"]): Plugin {
  const make = plugin.spec.view;
  if (!make) return plugin;
  let wasOpen = false;
  return new Plugin({
    ...plugin.spec,
    view: (view: EditorView) => {
      const inner = make(view);
      const st = key.getState(view.state) as { active?: boolean } | undefined;
      if (wasOpen && st?.active) {
        const before = Object.create(view.state) as EditorState;
        const field = (key as unknown as { key: string }).key;
        (before as unknown as Record<string, unknown>)[field] = { ...st, active: false, query: null, text: null, range: { from: 0, to: 0 } };
        queueMicrotask(() => {
          if (!view.isDestroyed && (key.getState(view.state) as { active?: boolean } | undefined)?.active) void inner.update?.(view, before);
        });
      }
      wasOpen = false;
      return {
        ...inner,
        destroy: () => {
          const s = suggestStore.get();
          wasOpen = !!s && s.kind === kind && s.editor?.view === view;
          inner.destroy?.();
        },
      };
    },
  });
}

function slashPlugin(editor: Editor): Plugin {
  const key = new PluginKey("slash");
  return keepOpen(slashSuggestion(editor, key), key, "slash");
}

function slashSuggestion(editor: Editor, key: PluginKey): Plugin {
  return Suggestion<InsertRun, InsertRun>({
    editor,
    pluginKey: key,
    char: "/",
    allowSpaces: true,
    allow: ({ state, range }) => {
      const $f = state.doc.resolve(range.from);
      return $f.parent.type.name === "paragraph" && !$f.node(1)?.type.spec.code;
    },
    items: () => [],
    command: ({ editor, range, props }) => props.run(editor, range),
    render: suggestRender("slash", insertKey),
  });
}

function mentionPlugin(editor: Editor, search: (q: string) => Promise<MentionItem[]>): Plugin {
  const key = new PluginKey("mention");
  return keepOpen(mentionSuggestion(editor, search, key), key, "mention");
}

function mentionSuggestion(editor: Editor, search: (q: string) => Promise<MentionItem[]>, key: PluginKey): Plugin {
  return Suggestion<MentionItem, MentionItem>({
    editor,
    pluginKey: key,
    char: "@",
    items: async ({ query }) => {
      const dates = editor.schema.nodes.dateMention ? dateItems(query) : [];
      const people = await search(query);
      return /^(to|da|pi)/i.test(query) ? [...dates, ...people] : [...people, ...dates];
    },
    command: ({ editor, range, props }) => {
      const after = editor.view.state.selection.$to.nodeAfter;
      if (after?.text?.startsWith(" ")) range.to += 1;
      const at = range.from;
      const node = props.date ? { type: "dateMention", attrs: { date: props.date } } : { type: "mention", attrs: { id: props.id, label: props.label, mentionSuggestionChar: "@" } };
      editor
        .chain()
        .focus()
        .insertContentAt(range, [node, { type: "text", text: " " }])
        .run();
      editor.view.dom.ownerDocument.defaultView?.getSelection()?.collapseToEnd();
      if (!props.date) ensureBlockIdAt(editor, Math.min(at, editor.state.doc.content.size));
      else if (props.pick) datePickStore.set(at);
    },
    allow: ({ state, range }) => {
      const $from = state.doc.resolve(range.from);
      const type = state.schema.nodes.mention;
      return !!type && !!$from.parent.type.contentMatch.matchType(type);
    },
    render: suggestRender("mention"),
  });
}

const installed = new WeakSet<Editor>();

export function installLate(editor: Editor, search: (q: string) => Promise<MentionItem[]>) {
  if (editor.isDestroyed || installed.has(editor)) return;
  installed.add(editor);
  const cursors = [dropCursor({ color: "currentColor", width: 3, class: "ProseMirror-dropcursor" }), gapCursor()];
  const first = [slashPlugin(editor), mentionPlugin(editor, search)];
  const last = [...linkPlugins(editor), ...cursors];
  editor.registerPlugin(first[0], (_, all) => [...first, ...all, ...last]);
  editor.view.dispatch(editor.state.tr);
}
