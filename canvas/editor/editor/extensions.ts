// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The canvas document's extensions, in the editor's order. The editor on screen and the app's
// headless readers and writers (exports, agent tools) share this one set, so both read the same schema.
import { Extension, type AnyExtension } from "@tiptap/core";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaretBase from "@tiptap/extension-collaboration-caret";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem } from "@tiptap/extension-list/task-item";
import { TaskList } from "@tiptap/extension-list/task-list";
import { Placeholder } from "@tiptap/extensions/placeholder";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { yCursorPlugin } from "@tiptap/y-tiptap";
import type { Awareness } from "y-protocols/awareness";
import type * as Y from "yjs";
import { nameWithDetail, type CanvasUser, type Role } from "../../ui/index";
import { ExtBlock } from "../ext/node";
import { caretFilter } from "../lib/assistant";
import { bridge } from "../lib/bridge";
import { readableOn } from "../lib/color";
import { postToHost } from "../lib/host";
import { peopleRef } from "../lib/people";
import { createStore } from "../lib/store";
import { insertUploads } from "../lib/uploads";
import { BlockRef, LiveBlock } from "../live/node";
import { liveCfg, parseBlockLink, type BlockLink } from "../live/state";
import { OfflineMarks } from "../offline/marks";
import { BASE_EXTENSIONS } from "./base";
import { BlockId } from "./blockId";
import { duplicateBlock, moveBlock, openBlockMenuAtCaret, topBlockAt } from "./blockops";
import { CanvasLink } from "./canvaslink";
import { caretClampPlugin } from "./carets";
import { ColumnTools } from "./columns";
import { deferFirstRender } from "./firstrender";
import { DateMention, TextColorMark } from "./inline";
import { mentionNode } from "./link";
import { openLinkActions, openLinkEditor } from "./linkstate";
import { Board, Bookmark, Callout, CanvasCodeBlock, CanvasImage, Chart, Column, Columns, CommentMark, Database, Embed, FileAttachment, Spreadsheet, Toggle, ToggleContent, ToggleSummary } from "./nodes";
import { PartsUndo } from "./partsundo";
import { TableNodes } from "./table";

/** Carets with the agent-safe awareness filter (lib/assistant.ts caretFilter). */
const CollaborationCaret = CollaborationCaretBase.extend({
  addProseMirrorPlugins() {
    const [listener] = this.parent?.() ?? [];
    const o = this.options;
    return [
      ...(listener ? [listener] : []),
      yCursorPlugin(o.provider.awareness, {
        awarenessStateFilter: caretFilter,
        // ADR-069 (owner, 2026-11-26): no "· in <canvas>" label; the caret shows the name only.
        cursorBuilder: (u) => o.render(u as Record<string, string>),
        selectionBuilder: (u) => o.selectionRender(u as Record<string, string>),
      }),
      caretClampPlugin(),
    ];
  },
});


/** A cursor label (docs/21): "Asha Rao · Design" when the name is shared, as the viewer sees it. */
export function caretCaption(u: { id?: string; name?: string; detail?: string }): string {
  const name = u.name ?? "";
  const people = peopleRef.current;
  return !people || !u.detail ? name : nameWithDetail({ id: u.id ?? "", name, detail: u.detail }, people.dupes());
}

// ---------- paste a URL → offer link / card / embed ----------

export interface PasteOffer {
  /** A link to a live file or to a block of a canvas (1d). */
  block?: BlockLink;
  url: string;
  from: number;
  to: number;
  rect: DOMRect;
}
export const pasteStore = createStore<PasteOffer | null>(null);

const PasteUrl = Extension.create({
  name: "pasteUrl",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("pasteUrl"),
        props: {
          handlePaste(view, event) {
            const text = event.clipboardData?.getData("text/plain")?.trim() ?? "";
            const html = event.clipboardData?.getData("text/html") ?? null;
            // 1d: a block link asks Live block / Reference / Link.
            const block = liveCfg.get().enabled && view.state.selection.empty ? parseBlockLink(text, html, liveCfg.get().link) : null;
            if (block && text && !/\s/.test(text) && !view.state.selection.$from.parent.type.spec.code) {
              const { from } = view.state.selection;
              editor.chain().insertContent({ type: "text", text, marks: /^https?:\/\//.test(text) ? [{ type: "link", attrs: { href: text } }] : [] }).run();
              const to = from + text.length;
              const c = view.coordsAtPos(to);
              pasteStore.set({ url: text, from, to, block, rect: new DOMRect(c.left, c.top, 1, c.bottom - c.top) });
              return true;
            }
            if (!/^https?:\/\/\S+$/.test(text) || !view.state.selection.empty) return false;
            const { from } = view.state.selection;
            if (view.state.selection.$from.parent.type.spec.code) return false;
            editor.chain().insertContent({ type: "text", text, marks: [{ type: "link", attrs: { href: text } }] }).run();
            const to = from + text.length;
            const c = view.coordsAtPos(to);
            pasteStore.set({ url: text, from, to, rect: new DOMRect(c.left, c.top, 1, c.bottom - c.top) });
            return true;
          },
        },
      }),
    ];
  },
});

// ---------- paste / drop files → upload (WEB-03) ----------

const FileDrop = Extension.create({
  name: "fileDrop",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("fileDrop"),
        props: {
          handlePaste(_view, event) {
            const files = Array.from(event.clipboardData?.files ?? []);
            if (!files.length || !editor.isEditable) return false;
            return insertUploads(editor, files);
          },
          handleDrop(view, event, _slice, moved) {
            const files = Array.from(event.dataTransfer?.files ?? []);
            if (moved || !files.length || !editor.isEditable) return false;
            event.preventDefault();
            let pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
            if (pos !== undefined) {
              // Drop between blocks, not inside a word.
              const $p = view.state.doc.resolve(pos);
              if ($p.depth > 0) pos = $p.after(1);
            }
            return insertUploads(editor, files, pos);
          },
        },
      }),
    ];
  },
});

// ---------- keyboard: ⌘K link, ⌘/ block menu, ⌘D duplicate, ⌘⇧↑/↓ move; clicks on links and mentions ----------

const EditorKeys = Extension.create({
  name: "mistyCanvasKeys",
  addKeyboardShortcuts() {
    const e = this.editor;
    const block = () => (e.isEditable ? topBlockAt(e.state, e.state.selection.from) : null);
    return {
      "Mod-k": () => openLinkEditor(e),
      "Mod-/": () => e.isEditable && openBlockMenuAtCaret(e),
      "Mod-d": () => {
        const b = block();
        return b ? duplicateBlock(e, b.pos, b.node) : false;
      },
      "Mod-Shift-ArrowUp": () => {
        const b = block();
        return b ? (moveBlock(e, b.pos, b.node, -1), true) : false;
      },
      "Mod-Shift-ArrowDown": () => {
        const b = block();
        return b ? (moveBlock(e, b.pos, b.node, 1), true) : false;
      },
    };
  },
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("mistyCanvasClicks"),
        props: {
          handleClick(view, pos, event) {
            const t = event.target as HTMLElement | null;
            const mention = t?.closest?.(".mention[data-id]");
            if (mention) {
              postToHost("UI_Mention_Click", { id: mention.getAttribute("data-id") });
              return false;
            }
            const a = t?.closest?.("a[href]");
            if (!a || !view.dom.contains(a)) return false;
            const href = a.getAttribute("href") ?? "";
            if (!editor.isEditable) {
              // Read-only: the browser follows the link (target=_blank); tell the host too.
              postToHost("UI_Link_Click", { url: href });
              return false;
            }
            if (event.metaKey || event.ctrlKey) {
              postToHost("UI_Link_Click", { url: href });
              window.open(href, "_blank", "noopener,noreferrer");
              return true;
            }
            // Let the caret land first, then offer open / edit / copy / remove.
            window.setTimeout(() => openLinkActions(editor, pos), 0);
            return false;
          },
        },
      }),
    ];
  },
});

export function initialsOf(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

function colorFor(id: string): string {
  const u = bridge.env?.users?.find((x) => x.id === id) ?? (bridge.env?.me?.id === id ? bridge.env.me : undefined);
  if (u) return u.color;
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ["#2a5ad7", "#7a45f0", "#e5602a", "#0e9a78", "#d63f78", "#b7791f", "#0b7fa6"][h % 7];
}

const MentionNode = mentionNode(colorFor);

export interface CanvasExtensionOptions {
  doc: Y.Doc;
  awareness: Awareness;
  role: Role;
  me: Pick<CanvasUser, "id" | "name" | "color">;
  /** An editor inside another: no pasting or dropping of files, no link offers, no editor keys. */
  nested?: boolean;
}

export function canvasExtensions(c: CanvasExtensionOptions): AnyExtension[] {
  return [
    ...BASE_EXTENSIONS,
    CanvasCodeBlock,
    BlockId,
    OfflineMarks,
    Collaboration.configure({ document: c.doc, field: "content", ySyncOptions: deferFirstRender() }),
    PartsUndo,
    CollaborationCaret.configure({
      provider: { awareness: c.awareness },
      user: { id: c.me.id, name: c.me.name, color: c.me.color, role: c.role },
      render: (u: Record<string, string>) => {
        const c = document.createElement("span");
        c.className = "collaboration-carets__caret";
        c.style.borderColor = u.color;
        if (u.id) c.dataset.uid = u.id;
        const l = document.createElement("div");
        l.className = "collaboration-carets__label";
        l.style.background = u.color;
        l.style.color = readableOn(u.color);
        l.textContent = caretCaption(u as { id?: string; name?: string; detail?: string });
        c.append(l);
        return c;
      },
      selectionRender: (u: Record<string, string>) => ({
        nodeName: "span",
        class: "collaboration-carets__selection",
        style: `background-color: color-mix(in srgb, ${u.color} 20%, transparent)`,
        "data-user": u.name,
      }),
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    ...TableNodes,
    Highlight,
    Placeholder.configure({
      includeChildren: true,
      showOnlyCurrent: true,
      placeholder: ({ node }) =>
        node.type.name === "heading" ? "Heading" : node.type.name === "toggleSummary" ? "Toggle" : "Type '/' for blocks",
    }),
    MentionNode,
    DateMention,
    CanvasLink,
    TextColorMark,
    Callout,
    Toggle,
    ToggleSummary,
    ToggleContent,
    Columns,
    Column,
    ColumnTools,
    Bookmark,
    Embed,
    FileAttachment,
    CanvasImage,
    Database,
    Board,
    Spreadsheet,
    Chart,
    ExtBlock,
    LiveBlock,
    BlockRef,
    CommentMark,
    ...(c.nested ? [] : [FileDrop, PasteUrl, EditorKeys]),
  ];
}
