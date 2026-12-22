// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { canvasExtensions } from "./extensions";
import { withInputRules } from "./profile";
import { renderContent } from "./firstrender";
import { isChangeOrigin } from "@tiptap/extension-collaboration";
import type * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";
import type { CanvasUser, Role } from "../../ui/index";
import { Ic } from "../icons";
import { useStore } from "../lib/store";
import { loadBoard, loadDatabase } from "./blockdata";
import { useShell } from "../components/overlay";
import { makeStore } from "../live/state";
const MakeLive = lazy(() => import("../live/make"));
import { galleryStore } from "../ext/model";
const BlockGallery = lazy(() => import("../ext/Gallery"));
const InsertMenu = lazy(() => import("./insert/InsertMenu"));
// WEB-08 budget: the @mention list and the paste-link menus load when first shown (and are
// fetched right after first paint, with the late plugins).
const popMenus = () => import("./popmenus");
const MentionMenu = lazy(() => popMenus().then((m) => ({ default: m.MentionMenu })));
const PasteOfferMenu = lazy(() => popMenus().then((m) => ({ default: m.PasteOfferMenu })));

const Gutter = lazy(() => import("./chrome").then((m) => ({ default: m.Gutter })));
const BlockMenu = lazy(() => import("./blockmenu").then((m) => ({ default: m.BlockMenu })));
const LinkPopover = lazy(() => import("./linkpop").then((m) => ({ default: m.LinkPopover })));
const TableMenu = lazy(() => import("./tablemenu").then((m) => ({ default: m.TableMenu })));
const MobileBar = lazy(() => import("./mobilebar").then((m) => ({ default: m.MobileBar })));
const SelectionToolbar = lazy(() => import("./chrome").then((m) => ({ default: m.SelectionToolbar })));
import { suggestStore } from "./suggest";
import { blockMenuStore } from "./blockops";
import { linkStore } from "./linkstate";
import { tableStore, trackTable } from "./tablestate";
import { peopleRef } from "../lib/people";
import { accessNote, secondLine } from "../../ui/index";

export interface EditorProps {
  doc: Y.Doc;
  awareness: Awareness;
  role: Role;
  me: CanvasUser;
  users: CanvasUser[];
  searchUsers(q: string): Promise<CanvasUser[]>;
  onReady(e: Editor | null): void;
  onComment(threadId: string): void;
  /** Quick starts shown under an empty canvas (templates, database, whiteboard, import). */
  emptyState?: EmptyAction[];
  /** LIVE-03: the editor of a live file inside a live block. No menus, gutter, @mentions or
   *  pasting and dropping of files: those act on the canvas (their stores are the page's). The
   *  "/" insert menu is offered, without live blocks and canvas actions (`insertCtx`). */
  nested?: boolean;
}

export interface EmptyAction {
  id: string;
  icon: string;
  label: string;
  run(): void;
}

export function CanvasEditor(p: EditorProps) {
  const { compact, root } = useShell();
  const searchRef = useRef(p.searchUsers);
  searchRef.current = p.searchUsers;
  const editable = p.role === "edit";

  const editor = useEditor(
    {
      editable,
      immediatelyRender: true,
      shouldRerenderOnTransaction: false,
      editorProps: { attributes: { class: "misty-canvas-prose", spellcheck: "true", "aria-label": "Canvas" } },
      ...withInputRules(canvasExtensions({ doc: p.doc, awareness: p.awareness, role: p.role, me: p.me, nested: p.nested })),
    },
    [p.doc],
  );

  useEffect(() => {
    editor.setEditable(editable);
  }, [editor, editable]);

  // Slash menu, @mentions, autolink and link-on-paste: plugins only, right after first paint.
  // A live block's own editor gets the "/" menu only (LIVE-03; the menu is the page's, drawn
  // by the canvas editor, and filtered for it in `insertCtx`).
  useEffect(() => {
    let off = false;
    const t = window.setTimeout(() => {
      void popMenus().catch(() => undefined);
      void import("./late")
        .then((m) => {
          if (!off)
            m.installLate(editor, async (q) => {
              const people = peopleRef.current;
              return (await searchRef.current(q)).slice(0, 8).map((u) => ({
                id: u.id,
                label: u.name,
                color: u.color,
                avatar: u.avatar,
                initials: people?.initialsOf(u.id, u.name),
                second: secondLine(u),
                note: accessNote(u) ?? undefined,
                dup: !!people?.isDuplicate(u.name),
              }));
            }, p.nested);
        })
        .catch(() => undefined);
    }, 0);
    return () => {
      off = true;
      window.clearTimeout(t);
    };
  }, [editor]);

  // Warm the database/board chunks once the page is idle so inserting one is instant.
  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadDatabase().catch(() => undefined);
      void loadBoard().catch(() => undefined);
    }, 2500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    p.onReady(editor);
    return () => p.onReady(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  // typing indicator for the avatar stack (docs/06 §3)
  useEffect(() => {
    let t: number | undefined;
    const on = ({ transaction }: { transaction: import("@tiptap/pm/state").Transaction }) => {
      if (!transaction.docChanged || isChangeOrigin(transaction)) return;
      if (!p.awareness.getLocalState()?.typing) p.awareness.setLocalStateField("typing", true);
      window.clearTimeout(t);
      t = window.setTimeout(() => p.awareness.setLocalStateField("typing", false), 1500);
    };
    editor.on("transaction", on);
    return () => {
      editor.off("transaction", on);
      window.clearTimeout(t);
    };
  }, [editor, p.awareness]);

  // Table tools follow the caret into a table (WEB-02).
  useEffect(() => (p.nested ? undefined : trackTable(editor)), [editor, p.nested]);

  const make = useStore(makeStore);
  const menu = useStore(blockMenuStore);
  const link = useStore(linkStore);
  const table = useStore(tableStore);
  useEffect(() => {
    // Read-only now (role change, conflict): close editing popovers.
    if (!editable) {
      blockMenuStore.set(null);
      linkStore.set(null);
    }
  }, [editable]);

  // PSYNC-BUG-3: the document's one render, after EditorContent (a child, so mounted first) has
  // set the node views.
  useLayoutEffect(() => {
    if (editor) renderContent(editor);
  }, [editor]);

  if (p.nested)
    return (
      <>
        <EditorContent editor={editor} />
        <PeerBars editor={editor} awareness={p.awareness} />
      </>
    );
  return (
    <>
      <EditorContent editor={editor} />
      {make && make.editor === editor ? (
        <Suspense fallback={null}>
          <MakeLive editor={editor} pos={make.pos} blockId={make.blockId} />
        </Suspense>
      ) : null}
      {editable && p.emptyState ? <EmptyState editor={editor} actions={p.emptyState} /> : null}
      <Suspense fallback={null}>
        {editable && !compact ? <Gutter editor={editor} /> : null}
        {!compact && p.role !== "view" ? <SelectionToolbar editor={editor} role={p.role} onComment={p.onComment} /> : null}
        {menu && editable ? (
          <BlockMenu
            editor={editor}
            anchor={new DOMRect(menu.rect.left, menu.rect.top, Math.max(1, menu.rect.right - menu.rect.left), menu.rect.bottom - menu.rect.top)}
            node={menu.node}
            pos={menu.pos}
            onClose={() => blockMenuStore.set(null)}
            onComment={p.onComment}
          />
        ) : null}
        {link && editable ? <LinkPopover editor={editor} edit={link} /> : null}
        {table && editable ? <TableMenu editor={editor} at={table} /> : null}
      </Suspense>
      <SuggestMenu editor={editor} />
      <GalleryHost editor={editor} />
      <PasteMenu editor={editor} />
      <PeerBars editor={editor} awareness={p.awareness} />
      <Suspense fallback={null}>{compact && p.role !== "view" && root ? <MobileBar editor={editor} role={p.role} onComment={p.onComment} /> : null}</Suspense>
    </>
  );
}

// ---------- slash / mention suggestion menu ----------

function SuggestMenu({ editor }: { editor: Editor }) {
  const s = useStore(suggestStore);
  if (!s || !s.rect) return null;
  if (s.kind === "mention")
    return (
      <Suspense fallback={null}>
        <MentionMenu s={s} />
      </Suspense>
    );

  // INS-01: the categorised insert menu (lazy, with its own keyboard model).
  return (
    <Suspense fallback={null}>
      <InsertMenu editor={editor} />
    </Suspense>
  );
}

/** The insert gallery (frames 6e-6f), opened from the / menu and the phone insert sheet. */
function GalleryHost({ editor }: { editor: Editor }) {
  const g = useStore(galleryStore);
  if (!g.open) return null;
  return (
    <Suspense fallback={null}>
      <BlockGallery editor={editor} category={g.category} onClose={() => galleryStore.set({ open: false })} />
    </Suspense>
  );
}

function PasteMenu({ editor }: { editor: Editor }) {
  const o = useStore(pasteStore);
  if (!o) return null;
  return (
    <Suspense fallback={null}>
      <PasteOfferMenu editor={editor} o={o} />
    </Suspense>
  );
}

// ---------- block-level presence bars (docs/06 §3) ----------

/** The editor's DOM, or null before the view is mounted (tiptap throws then). */
function viewDom(editor: Editor): HTMLElement | null {
  try {
    return editor.view.dom as HTMLElement;
  } catch {
    return null;
  }
}

function PeerBars({ editor, awareness }: { editor: Editor; awareness: Awareness }) {
  const [bars, setBars] = useState<{ key: string; top: number; height: number; color: string }[]>([]);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const dom = viewDom(editor);
        if (!dom) return;
        // Nobody else's caret: nothing to measure (reading the layout here forced a full layout
        // on every transaction while a large canvas loads, PSYNC-BUG-3).
        const carets = dom.querySelectorAll<HTMLElement>(".collaboration-carets__caret");
        if (!carets.length) return setBars((b) => (b.length ? [] : b));
        const host = dom.offsetParent as HTMLElement | null;
        if (!host) return;
        const hr = host.getBoundingClientRect();
        const out: typeof bars = [];
        const seen = new Set<Element>();
        carets.forEach((c) => {
          let blk: HTMLElement | null = c;
          while (blk && blk.parentElement !== dom) blk = blk.parentElement;
          if (!blk || seen.has(blk)) return;
          seen.add(blk);
          const r = blk.getBoundingClientRect();
          out.push({ key: (c.dataset.uid ?? "") + out.length, top: r.top - hr.top + 4, height: Math.max(12, r.height - 8), color: c.style.borderColor });
        });
        setBars(out);
      });
    };
    awareness.on("change", calc);
    editor.on("transaction", calc);
    const ro = new ResizeObserver(calc);
    // The view mounts with EditorContent; a host that renders first waits a frame for it.
    let tries = 0;
    const watch = () => {
      const dom = viewDom(editor);
      if (dom) ro.observe(dom);
      else if (tries++ < 60) raf = requestAnimationFrame(watch);
    };
    watch();
    calc();
    return () => {
      cancelAnimationFrame(raf);
      awareness.off("change", calc);
      editor.off("transaction", calc);
      ro.disconnect();
    };
  }, [editor, awareness]);
  return (
    <>
      {bars.map((b) => (
        <span key={b.key} className="peerbar" style={{ top: b.top, height: b.height, background: b.color }} />
      ))}
    </>
  );
}


// ---------- empty canvas: an invitation instead of a blank page ----------

function EmptyState({ editor, actions }: { editor: Editor; actions: EmptyAction[] }) {
  const empty = useEditorState({ editor, selector: ({ editor: e }) => e.isEmpty });
  if (!empty) return null;
  return (
    <div className="empty-start" role="group" aria-label="Start this canvas">
      <p>
        Type, or press <kbd>/</kbd> for blocks. Or start with
      </p>
      <div className="chips">
        {actions.map((a) => (
          <button key={a.id} className="chip" onClick={a.run}>
            <Ic name={a.icon} size={15} />
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
