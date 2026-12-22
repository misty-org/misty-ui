// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Editor } from "@tiptap/react";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import type { BlockEnv, CanvasUser } from "../ui/index";
import type { Collab, ExportFormat, Session } from "./host";
import { Ic, loadExtraIcons } from "./icons";
import { CanvasEditor } from "./editor/CanvasEditor";
import { focusEndOnClickBelow } from "./editor/clickBelow";
import { flashBlock } from "./editor/blockId";
import { loadDatabase } from "./editor/blockdata";
import { blockActions } from "./editor/chart/actions";
import type { TB } from "./editor/content";
import type { EmptyAction } from "./editor/CanvasEditor";
import { assetVersion, resolveAsset } from "./lib/assets";
import { BridgeCtx, setBridge, type Bridge } from "./lib/bridge";
import { pickFile } from "./lib/pickfile";
import { deleteThread, useThreads } from "./lib/comments";
import { serverIcons } from "./lib/icons";
import { onHost, postToHost } from "./lib/host";
import { linkTarget } from "./editor/blockLink";
import { META_ORIGIN, setMeta, useLastEdit, useMeta } from "./lib/meta";
import { isMac } from "./lib/keys";
import { usePeers, type Peer } from "./lib/presence";
import { People, setPeople } from "./lib/people";
import { DIAGRAM_FORMATS, importOpenStore, importStore, openImport, type ImportFormat } from "./lib/importflag";
import { exportBoardText } from "./lib/boardexport";
import { toast, useStore } from "./lib/store";
import { DocHeader } from "./components/DocHeader";
import type { ImportResult } from "./components/Dialogs";
import { ShellCtx, Toasts } from "./components/overlay";
import { TopBar } from "./components/TopBar";
import type { Template } from "./templates";

// Everything below is off the first paint (docs/02 §7 bundle budget): it loads
// when first shown.
const Gallery = lazy(() => import("./components/Gallery").then((m) => ({ default: m.Gallery })));
const CommentsPanel = lazy(() => import("./components/CommentsPanel").then((m) => ({ default: m.CommentsPanel })));
const ImportDialog = lazy(() => import("./components/Dialogs").then((m) => ({ default: m.ImportDialog })));
const UrlPrompt = lazy(() => import("./components/Dialogs").then((m) => ({ default: m.UrlPrompt })));
const ImportInto = lazy(() => import("./components/ImportInto").then((m) => ({ default: m.ImportInto })));
const CsvImportDialog = lazy(() => loadDatabase().then((m) => ({ default: m.CsvImportDialog })));
const Shortcuts = lazy(() => import("./components/Shortcuts").then((m) => ({ default: m.Shortcuts })));
// VH-01d: the version history panel, preview and changes (its own chunk, with its CSS).
const HistoryRoot = lazy(() => import("./history/root"));
// SRCH-01/04: the find bar and "Search all canvases" load when first opened (initial JS budget).
const FindBar = lazy(() => import("./find/FindBar").then((m) => ({ default: m.FindBar })));
const SearchAll = lazy(() => import("./search/SearchAll").then((m) => ({ default: m.SearchAll })));
// LINK-04 (ADR-081): `[[`, Linked from, previews and chips; a chunk of its own.
const LinksRoot = lazy(() => import("./links/root"));
// GRAPH-02/03 (ADR-082): the local and full knowledge graph; a chunk of its own (GRAPH-A4).
const GraphRoot = lazy(() => import("./graph/root"));
// Fetched after first paint, so they show at once when needed.
const replaceConfirm = () => import("./components/ReplaceConfirm");
const ReplaceConfirm = lazy(() => replaceConfirm().then((m) => ({ default: m.ReplaceConfirm })));
const PersonCards = lazy(() => import("./components/PersonCard").then((m) => ({ default: m.PersonCards })));

function Splash() {
  return (
    <div className="splash" aria-busy="true" aria-label="Loading canvas">
      <div className="skel">
        <i style={{ width: 52, height: 52, borderRadius: 14 }} />
        <i style={{ width: "55%", height: 30, borderRadius: 8 }} />
        <i style={{ width: "30%" }} />
        <i style={{ width: "92%", marginTop: 18 }} />
        <i style={{ width: "84%" }} />
        <i style={{ width: "66%" }} />
      </div>
    </div>
  );
}

/** The compact breakpoint in CSS px: 45em of the root font size (ADR-050). */
function compactBelow(): number {
  const fs = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return 45 * (Number.isFinite(fs) && fs > 0 ? fs : 16);
}

export function Workspace({ session, collab }: { session: Session; collab: Collab }) {
  const { doc, awareness } = collab;
  const hostName = session.hostName;
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  const { role } = session;
  // The modals and person cards load right after first paint (WEB-08), ready before they show.
  useEffect(() => {
    const t = window.setTimeout(() => {
      void replaceConfirm().catch(() => undefined);
      void import("./components/PersonCard").catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  const [unsaved, setUnsaved] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [screen, setScreen] = useState<"editor" | "gallery">("editor");
  const [side, setSide] = useState<"comments" | "history" | "links" | "graph" | null>(null);
  // GRAPH-02: the full graph, over the editor (from the local panel).
  const [graphFull, setGraphFull] = useState(false);
  // VH-01d: `nameReq` opens the naming popover from the menu; `previewing` hides the live canvas.
  const [nameReq, setNameReq] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  // A naming request is for the panel it opened; reopening the panel later must not re-ask.
  useEffect(() => {
    if (side !== "history") setNameReq(0);
  }, [side]);
  const [active, setActive] = useState<string | null>(null);
  const [wide, setWide] = useState(() => {
    try {
      return localStorage.getItem("misty-canvas:wide") === "1";
    } catch {
      return false;
    }
  });
  const [following, setFollowing] = useState<string | null>(null);
  const [lastEditBy, setLastEditBy] = useState<string | null>(null);
  const [csv, setCsv] = useState<((csv: string) => void) | null>(null);
  const [urlAsk, setUrlAsk] = useState<{ kind: "bookmark" | "embed"; cb: (u: string) => void } | null>(null);
  const [importing, setImporting] = useState(false);
  const [confirmTpl, setConfirmTpl] = useState<(() => void) | null>(null);
  const [help, setHelp] = useState(false);
  // SRCH-01: the find bar (`replace` opens the replace row; `tick` re-focuses it on ⌘F again).
  const [find, setFind] = useState<{ initial: string; replace: boolean; tick: number } | null>(null);
  const [searchAll, setSearchAll] = useState(false);
  const pendingThread = useRef<string | null>(null);
  // FC-10: "Import…" in the slash and "…" menus, for the formats the app takes.
  const impFormats = useMemo<ImportFormat[]>(() => (role === "edit" ? session.importFormats : []), [session, role]);
  useEffect(() => importStore.set({ formats: impFormats }), [impFormats]);
  const impOpen = useStore(importOpenStore);
  const [importInto, setImportInto] = useState(false);
  // DGM-14.6: "Import…" in diagram mode adds to that board.
  const [importBoard, setImportBoard] = useState<string | null>(null);
  const impSeen = useRef(impOpen);
  useEffect(() => {
    if (impOpen !== impSeen.current) {
      impSeen.current = impOpen;
      if (impFormats.length) setImportInto(true);
    }
  }, [impOpen, impFormats]);
  const meta = useMeta(doc);
  const lastEdit = useLastEdit(doc);
  const peers = usePeers(awareness);
  const threads = useThreads(doc);
  const openThreads = threads.filter((t) => !t.resolved).length;

  const me: CanvasUser = useMemo(
    () => ({ ...session.user, avatar: session.user.avatar ?? undefined }),
    [session.user],
  );

  // Template / picker icons: fetch right after first paint (the header may use one).
  useEffect(() => {
    const t = window.setTimeout(() => void loadExtraIcons(), 300);
    return () => window.clearTimeout(t);
  }, []);

  // ---------- layout ----------
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setRoot(el);
    // ADR-050: the phone/side-panel breakpoint is 45em (720 px at the default 16 px), so a
    // larger default font size switches to the compact layout sooner, like a media query.
    const ro = new ResizeObserver(() => setCompact(el.clientWidth < compactBelow()));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ---------- people (docs/21: mentions, assignees, presence) ----------
  // docs/21 revision 2: the canvas's members, the same list for everyone with access.
  const people = useMemo(() => {
    const p = new People({ members: session.host.members, me }, doc);
    // Set before the editor's first render, so mention chips show members' current names.
    setPeople(p);
    return p;
  }, [session, doc, me]);
  useEffect(() => {
    setPeople(people);
    // The doc observer lives as long as the doc (StrictMode re-runs this effect).
    return () => setPeople(null);
  }, [people]);
  const peopleVersion = useSyncExternalStore(people.version.subscribe, people.version.get);
  useEffect(() => {
    people.setPeers(peers.filter((p) => !p.me).map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar ?? undefined, detail: p.detail })));
  }, [people, peers]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allUsers = useMemo(() => people.pickable(), [people, peopleVersion]);

  const searchUsers = useCallback((q: string): Promise<CanvasUser[]> => people.search(q), [people]);

  // ---------- unsaved changes, and who edited last ----------
  useEffect(() => {
    const onUpdate = (_u: Uint8Array, origin: unknown) => {
      // The app applies other people's changes without an origin.
      if (origin === null) {
        const typer = peersRef.current.find((p) => !p.me && p.typing);
        setLastEditBy(typer ? typer.name.split(" ")[0] : null);
        return;
      }
      setLastEditBy(null);
      setUnsaved(true);
    };
    doc.on("update", onUpdate);
    return () => doc.off("update", onUpdate);
  }, [doc]);

  const peersRef = useRef<Peer[]>(peers);
  peersRef.current = peers;

  const doExport = (format: ExportFormat) => session.host.exportFile?.(format, meta.title || session.file.name);

  useEffect(() => postToHost("App_LoadingStatus", { Status: "Document_Loaded" }), []);

  // ---------- first open ----------
  const seeded = useRef(false);
  useEffect(() => {
    if (!editor || seeded.current) return;
    seeded.current = true;
    if (role === "edit" && !meta.title && session.file.name) setMeta(doc, { title: session.file.name }, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  // ---------- undo across blocks (docs/06 §4) ----------
  // One undo stack for your own changes: text (y-prosemirror), database cells and the
  // header (title, icon, colour). Collaborators' changes are never undone.
  useEffect(() => {
    if (!editor) return;
    const um = yUndoPluginKey.getState(editor.state)?.undoManager;
    if (!um) return;
    um.addToScope([doc.getMap("meta"), doc.getMap("databases")]);
    um.trackedOrigins.add(META_ORIGIN);
    let off = false;
    loadDatabase()
      .then((m) => !off && um.trackedOrigins.add(m.DB_ORIGIN))
      .catch(() => undefined);
    return () => {
      off = true;
    };
  }, [editor, doc]);

  // ---------- deep links to a block: `#block=b_...` or the host's Action_ScrollToBlock ----------
  // GRAPH-02: Enter or a double-click opens a canvas through the host (decision 9).
  const openFromGraph = (fileId: string, blockId: string | null) => {
    if (fileId !== session.file.id) postToHost("UI_OpenFile", { fileId, ...(blockId ? { blockId } : {}), newTab: false });
    else if (blockId) scrollToBlock(blockId);
  };
  const scrollToBlock = useCallback(
    (id: string) => {
      if (!editor || !flashBlock(editor, id)) toast("That block isn't in this canvas any more", { icon: "link" });
    },
    [editor],
  );
  useEffect(() => {
    if (!editor) return;
    // BRD-21: `&shape=<id>` (Copy link to shape) also opens the board at that shape. A board that
    // mounts later reads it from the hash itself (`@misty/canvas/board`, SHAPE_EVENT).
    const showShape = (shapeId: unknown) => typeof shapeId === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(shapeId) && window.dispatchEvent(new CustomEvent("misty-canvas-board-shape", { detail: { shapeId } }));
    const { blockId: id, shapeId } = linkTarget(window.location.hash);
    const t = id ? window.setTimeout(() => (scrollToBlock(id), showShape(shapeId)), 600) : undefined;
    const off = onHost("Action_ScrollToBlock", (v) => typeof v.blockId === "string" && scrollToBlock(v.blockId));
    return () => {
      window.clearTimeout(t);
      off();
    };
  }, [editor, scrollToBlock]);

  // ---------- find in this canvas (SRCH-01) and search across canvases (SRCH-04) ----------
  const openFind = useCallback(
    (replace: boolean) => {
      let initial = "";
      if (editor && !editor.state.selection.empty) {
        const { from, to } = editor.state.selection;
        const t = editor.state.doc.textBetween(from, to, "\n");
        if (t && !t.includes("\n") && t.length <= 200) initial = t;
      }
      setFind((f) => ({ initial: initial || f?.initial || "", replace, tick: (f?.tick ?? 0) + 1 }));
    },
    [editor],
  );
  const openFindRef = useRef(openFind);
  openFindRef.current = openFind;

  // ---------- keyboard shortcuts help: `?` outside text, Mod-Shift-/ anywhere ----------
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const inText = !!t?.closest?.("input,textarea,select,[contenteditable=true]");
      const mod = isMac ? e.metaKey : e.ctrlKey;
      // VH-01d frame 1a: ⌥⌘H (Ctrl+Alt+H elsewhere) opens or closes Version history.
      if (mod && e.altKey && !e.shiftKey && e.code === "KeyH") {
        e.preventDefault();
        setSide((s) => (s === "history" ? null : "history"));
        return;
      }
      // SRCH-01: ⌘F / Ctrl+F opens our find while focus is in the canvas (not in a side panel
      // or dialog: the browser's own find works there); ⌘⌥F / Ctrl+H opens replace.
      // SRCH-04: ⌘⇧F / Ctrl+Shift+F searches all canvases.
      if (mod && e.code === "KeyF" && !e.shiftKey) {
        if (t?.closest?.(".side, [role=dialog], .vh-panel")) return;
        e.preventDefault();
        openFindRef.current(e.altKey);
        return;
      }
      if (!isMac && e.ctrlKey && !e.shiftKey && !e.altKey && e.code === "KeyH") {
        if (t?.closest?.(".side, [role=dialog]")) return;
        e.preventDefault();
        openFindRef.current(true);
        return;
      }
      if (mod && e.shiftKey && e.code === "KeyF") {
        e.preventDefault();
        setSearchAll(true);
        return;
      }
      if ((mod && e.shiftKey && (e.code === "Slash" || e.key === "?")) || (!inText && !mod && !e.altKey && e.key === "?")) {
        e.preventDefault();
        setHelp(true);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  // ---------- bridge for node views & editor plugins ----------

  // Blocks (board images, …) store files the same way (BlockEnv.upload).
  // The editor's undo manager (y-prosemirror) is the canvas's one undo stack (docs/06 §4): database
  // and board blocks add their edits to it, so ⌘Z / ⌘⇧Z step through text, cells and shapes in order.
  const undoManager = useMemo(() => (editor ? yUndoPluginKey.getState(editor.state)?.undoManager : undefined), [editor]);
  const assetTick = useStore(assetVersion);
  const env: BlockEnv = useMemo(
    () => ({
      role, me, users: allUsers, person: (id: string) => people.get(id), compact, toast: (m, action) => toast(m, { action }), upload: session.host.upload, resolveAsset: (src: string) => resolveAsset(src), undoManager,
      exportBoard: exportBoardText,
      importToBoard: impFormats.some((f) => DIAGRAM_FORMATS.includes(f)) ? (id) => (setImportBoard(id), setImportInto(true)) : undefined,
      // DGM-17: Add your own icon, cleaned by the app.
      icons: serverIcons,
      // SHEET-06 (4h, 8a): charts and spreadsheet ⇄ database, placed after the block (loaded on use).
      ...(role === "edit" && editor ? blockActions(editor, doc, () => allUsers, (m) => toast(m)) : {}),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, me, allUsers, people, compact, session, undoManager, impFormats, doc, editor, assetTick],
  );

  const openThread = useCallback((id: string) => {
    setSide("comments");
    setActive(id);
  }, []);

  const bridgeValue: Bridge = useMemo(
    () => ({
      doc,
      awareness,
      env,
      session,
      importCsv: (cb) => setCsv(() => cb),
      promptUrl: (kind, cb) => setUrlAsk({ kind, cb }),
      pickFile,
      upload: session.host.upload,
      openThread,
      linkClick: (url) => session.host.linkClick?.(url),
    }),
    [doc, awareness, env, session, openThread],
  );
  setBridge(bridgeValue);

  // ---------- comments ----------
  const removeMarks = useCallback(
    (id: string) => {
      if (!editor || role !== "edit") return;
      const type = editor.schema.marks.commentMark;
      const tr = editor.state.tr;
      editor.state.doc.descendants((n, pos) => {
        n.marks.forEach((m) => m.type === type && m.attrs.threadId === id && tr.removeMark(pos, pos + n.nodeSize, m));
      });
      if (tr.docChanged) editor.view.dispatch(tr);
    },
    [editor, role],
  );
  const dropIfEmpty = useCallback(
    (id: string | null) => {
      if (!id || pendingThread.current !== id) return;
      const t = threads.find((x) => x.id === id);
      if (t && !t.messages.length) {
        removeMarks(id);
        deleteThread(doc, id);
      }
      pendingThread.current = null;
    },
    [threads, removeMarks, doc],
  );
  const onComment = useCallback(
    (id: string) => {
      dropIfEmpty(pendingThread.current);
      pendingThread.current = id;
      setSide("comments");
      setActive(id);
    },
    [dropIfEmpty],
  );
  const closeSide = () => {
    dropIfEmpty(pendingThread.current);
    setSide(null);
    setActive(null);
  };
  const jump = (id: string) => {
    setActive(id);
    const el = scrollRef.current?.querySelector(`.cmt[data-thread="${CSS.escape(id)}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (compact) setSide(null);
  };
  const threadCss = useMemo(
    () =>
      threads
        .filter((t) => t.resolved)
        .map((t) => `.ProseMirror .cmt[data-thread="${CSS.escape(t.id)}"]{background:none;border-bottom:0;cursor:text}`)
        .join("") +
      (active && side ? `.ProseMirror .cmt[data-thread="${CSS.escape(active)}"]{background:color-mix(in srgb,var(--amber-fg) 30%,transparent)}` : ""),
    [threads, active, side],
  );

  // ---------- follow mode ----------
  const follow = useCallback(
    (p: Peer, start?: boolean) => {
      if (following === p.id) {
        if (!start) setFollowing(null);
        return;
      }
      const target = scrollRef.current?.querySelector(`.collaboration-carets__caret[data-uid="${CSS.escape(p.id)}"]`);
      const board = awareness.getStates().get(p.clientId)?.board as { id?: string } | undefined;
      const el = target ?? (board ? scrollRef.current?.querySelector(board.id ? `[data-board="${CSS.escape(board.id)}"]` : "[data-board]") : null);
      if (!el) {
        toast(p.role === "view" ? `${p.name.split(" ")[0]} is viewing the canvas` : `${p.name.split(" ")[0]} isn't editing right now`, { avatar: { name: p.name, color: p.color } });
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setFollowing(p.id);
      toast(`Following ${p.name.split(" ")[0]}. Scroll to stop.`, { avatar: { name: p.name, color: p.color } });
    },
    [following, awareness],
  );
  useEffect(() => {
    if (!following) return;
    const sc = scrollRef.current;
    const stop = () => setFollowing(null);
    const track = () => {
      const el = sc?.querySelector(`.collaboration-carets__caret[data-uid="${CSS.escape(following)}"]`);
      if (!el || !sc) return;
      const r = el.getBoundingClientRect();
      const sr = sc.getBoundingClientRect();
      if (r.top < sr.top + 60 || r.bottom > sr.bottom - 60) el.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    awareness.on("change", track);
    sc?.addEventListener("wheel", stop, { passive: true });
    sc?.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      awareness.off("change", track);
      sc?.removeEventListener("wheel", stop);
      sc?.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [following, awareness]);

  // ---------- templates & starts ----------
  const applyBlocks = useCallback(
    (blocks: TB[], m: { title: string; icon: string; tone: string; template: string }) => {
      if (!editor) return;
      const run = async () => {
        let content;
        try {
          const { buildDoc } = await import("./editor/content");
          content = await buildDoc(blocks, { doc, me: { id: me.id, name: me.name } });
        } catch {
          return toast("That template couldn't load. Check your connection and try again.", { icon: "triangle-alert" });
        }
        setMeta(doc, { title: m.title, icon: m.icon, tone: m.tone as never, template: m.template });
        editor.commands.setContent(content);
        setScreen("editor");
        scrollRef.current?.scrollTo({ top: 0 });
        window.setTimeout(() => {
          if (!compact) editor.commands.focus("start");
        }, 50);
      };
      if (editor.isEmpty) void run();
      else setConfirmTpl(() => () => void run());
    },
    [editor, doc, me, compact],
  );
  const pickTemplate = (t: Template) => {
    applyBlocks(t.blocks, { title: !meta.title || meta.template ? t.name : meta.title, icon: t.icon, tone: t.tone, template: t.id });
    toast(`Started from “${t.name}”`, { icon: "layout-template" });
  };
  const start = (k: "blank" | "dbblank" | "boardblank" | "import") => {
    if (k === "import") return setImporting(true);
    const map: Record<string, [string, string, TB[]]> = { blank: ["file-text", "gray", [{ k: "p", html: "" }]], dbblank: ["database", "blue", [{ k: "db", preset: "blank" }]], boardblank: ["shapes", "purple", [{ k: "board", preset: "blank" }]] };
    const [icon, tone, blocks] = map[k];
    applyBlocks(blocks, { title: meta.title, icon, tone, template: k });
  };
  const doImport = (r: ImportResult) => {
    if (!editor) return;
    const run = async () => {
      try {
        if (r.kind === "csv") {
          const { importCsvToDatabase } = await loadDatabase();
          const id = importCsvToDatabase(doc, r.text, r.name);
          editor.commands.setContent({ type: "doc", content: [{ type: "database", attrs: { dbId: id } }, { type: "paragraph" }] });
          setMeta(doc, { title: r.name, icon: "database", tone: "green", template: "import" });
        } else {
          const html = r.kind === "md" ? ((await import("marked")).marked.parse(r.text, { async: false }) as string) : r.text;
          editor.commands.setContent(html);
          setMeta(doc, { title: r.name, icon: "file-text", tone: "green", template: "import" });
        }
      } catch {
        return toast("The import didn't work. Check your connection and try again.", { icon: "triangle-alert" });
      }
      setScreen("editor");
      toast(`Imported “${r.name}”`, { icon: "upload" });
    };
    if (editor.isEmpty) void run();
    else setConfirmTpl(() => () => void run());
  };

  // ---------- empty canvas invitations ----------
  const emptyActions: EmptyAction[] = useMemo(
    () => [
      { id: "tpl", icon: "layout-template", label: "Templates", run: () => setScreen("gallery") },
      { id: "db", icon: "database", label: "Database", run: () => start("dbblank") },
      { id: "board", icon: "shapes", label: "Whiteboard", run: () => start("boardblank") },
      { id: "import", icon: "upload", label: "Import", run: () => start("import") },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, meta.title, compact],
  );

  const shell = useMemo(() => ({ root, compact }), [root, compact]);
  return (
    <ShellCtx.Provider value={shell}>
      <BridgeCtx.Provider value={bridgeValue}>
        <div className={"app misty-canvas-root" + (compact ? " compact" : "") + (role !== "edit" ? " ro" : "")} ref={rootRef}>
          <style>{threadCss}</style>
          {screen === "gallery" ? (
            <Suspense fallback={<Splash />}>
            <Gallery
              parent={hostName}
              canBack
              onBack={() => setScreen("editor")}
              onUse={pickTemplate}
              onStart={start}
            />
            </Suspense>
          ) : null}
          <div className={screen === "gallery" ? "hidden" : "wsp" + (side === "history" ? " vh-open" : "") + (previewing && side === "history" ? " vh-previewing" : "")}>
            <TopBar
              meta={meta}
              parent={hostName}
              hostName={hostName}
              unsaved={unsaved}
              peers={peers}
              following={following}
              openThreads={openThreads}
              commentsOpen={side === "comments"}
              wide={wide}
              onFollow={follow}
              onComments={() => (side === "comments" ? closeSide() : setSide("comments"))}
              onImportInto={impFormats.length ? openImport : undefined}
              onWide={() =>
                setWide((w) => {
                  try {
                    localStorage.setItem("misty-canvas:wide", w ? "0" : "1");
                  } catch {
                    /* private mode */
                  }
                  return !w;
                })
              }
              onExport={session.host.exportFile ? doExport : undefined}
              onHistory={() => setSide("history")}
              onNameVersion={role === "edit" ? () => (setSide("history"), setNameReq((n) => n + 1)) : undefined}
              onShortcuts={() => setHelp(true)}
              onFind={editor ? () => openFind(false) : undefined}
              onSearchAll={() => setSearchAll(true)}
              onLinkedFrom={() => setSide((s) => (s === "links" ? null : "links"))}
              onGraph={() => setSide((s) => (s === "graph" ? null : "graph"))}
              graphOpen={side === "graph"}
            />
            {role === "edit" ? null : (
              <div className="banner info">
                <Ic name={role === "view" ? "eye" : "message-square-plus"} />
                <span>{role === "view" ? `You can view this canvas. Ask in ${hostName} for edit access.` : "You can comment. Select text to start a thread."}</span>
              </div>
            )}
            <div className="body">
              <div className="scroll" ref={scrollRef} onMouseDown={(e) => { if (focusEndOnClickBelow(editor, e.target, e.clientY)) e.preventDefault(); }}>
                <div className={"doc" + (wide && !compact ? " wide" : "")}>
                  <DocHeader
                    doc={doc}
                    meta={meta}
                    editable={role === "edit"}
                    hostName={hostName}
                    lastEdit={lastEdit}
                    lastEditBy={lastEditBy}
                    peopleHere={peers.length}
                    onEnter={() => editor?.commands.focus("start")}
                  />
                  <CanvasEditor
                    doc={doc}
                    awareness={awareness}
                    role={role}
                    me={me}
                    users={allUsers}
                    searchUsers={searchUsers}
                    onReady={setEditor}
                    onComment={onComment}
                    emptyState={emptyActions}
                  />
                </div>
              </div>
              {searchAll ? (
                <Suspense fallback={null}>
                  <SearchAll
                    hostName={hostName}
                    fileId={session.file.id}
                    compact={compact}
                    onClose={() => setSearchAll(false)}
                    onOpenHere={(blockId, q) => {
                      if (blockId) scrollToBlock(blockId);
                      setFind((f) => ({ initial: q, replace: false, tick: (f?.tick ?? 0) + 1 }));
                    }}
                    onOpenFile={(h, newTab) => postToHost("UI_OpenFile", { fileId: h.fileId, ...(h.blockId ? { blockId: h.blockId } : {}), newTab })}
                  />
                </Suspense>
              ) : null}
              {editor ? (
                <Suspense fallback={null}>
                  <LinksRoot
                    editor={editor}
                    fileId={session.file.id}
                    title={meta.title || session.file.name}
                    canEdit={role === "edit"}
                    compact={compact}
                    side={side === "links"}
                    setSide={(open) => setSide(open ? "links" : (s) => (s === "links" ? null : s))}
                    toast={(m, o) => toast(m, o ?? {})}
                    open={(fileId, blockId, newTab) =>
                      fileId === session.file.id && blockId ? scrollToBlock(blockId) : postToHost("UI_OpenFile", { fileId, ...(blockId ? { blockId } : {}), newTab })
                    }
                    scrollToBlock={scrollToBlock}
                    onComments={role !== "view" || threads.length ? () => setSide("comments") : undefined}
                  />
                </Suspense>
              ) : null}
              {side === "graph" ? (
                <Suspense fallback={<aside className="side" aria-label="Local graph" aria-busy="true" />}>
                  <GraphRoot
                    mode="local"
                    fileId={session.file.id}
                    title={meta.title || session.file.name}
                    userId={session.user.id}
                    hostName={hostName}
                    compact={compact}
                    open={openFromGraph}
                    onClose={() => setSide(null)}
                    onFull={() => setGraphFull(true)}
                    onLinkedFrom={() => setSide("links")}
                    toast={(m) => toast(m, {})}
                  />
                </Suspense>
              ) : null}
              {graphFull ? (
                <Suspense fallback={null}>
                  <GraphRoot
                    mode="full"
                    fileId={session.file.id}
                    title={meta.title || session.file.name}
                    userId={session.user.id}
                    hostName={hostName}
                    compact={compact}
                    open={openFromGraph}
                    onClose={() => setGraphFull(false)}
                    onLinkedFrom={() => setSide("links")}
                    toast={(m) => toast(m, {})}
                  />
                </Suspense>
              ) : null}
              {find && editor ? (
                <Suspense fallback={null}>
                  <FindBar
                    editor={editor}
                    doc={doc}
                    canReplace={role === "edit"}
                    compact={compact}
                    initial={find.initial}
                    replace={find.replace}
                    focusTick={find.tick}
                    scrollEl={scrollRef.current}
                    toast={(m, o) => toast(m, o ?? {})}
                    onClose={() => setFind(null)}
                  />
                </Suspense>
              ) : null}
              {side === "comments" ? (
                <Suspense fallback={<aside className="side" aria-label="Comments" aria-busy="true" />}>
                  <CommentsPanel doc={doc} threads={threads} active={active} role={role} me={me} users={allUsers} onActivate={setActive} onJump={jump} onClose={closeSide} onLinkedFrom={() => setSide("links")} />
                </Suspense>
              ) : null}
              {side === "history" ? (
                <Suspense fallback={<aside className="side" aria-label="Version history" aria-busy="true" />}>
                  <HistoryRoot
                    hostName={hostName}
                    bridge={bridgeValue}
                    liveDoc={doc}
                    me={me}
                    peers={peers}
                    person={(id) => people.get(id)}
                    compact={compact}
                    role={role}
                    nameReq={nameReq}
                    onClose={() => setSide(null)}
                    onPreview={setPreviewing}
                  />
                </Suspense>
              ) : null}
            </div>
          </div>
          <Toasts />
          <Suspense fallback={null}>
            <PersonCards root={root} people={people} />
          </Suspense>

          <Suspense fallback={null}>
          {csv ? (
            <CsvImportDialog
              open
              env={env}
              onClose={() => setCsv(null)}
              onImport={(text) => {
                const cb = csv;
                setCsv(null);
                cb(text);
              }}
            />
          ) : null}
          {help ? <Shortcuts onClose={() => setHelp(false)} /> : null}
          {urlAsk ? <UrlPrompt kind={urlAsk.kind} onClose={() => setUrlAsk(null)} onUrl={urlAsk.cb} /> : null}
          {importInto && editor ? (
            <ImportInto editor={editor} doc={doc} formats={impFormats} boardId={importBoard} onClose={() => (setImportInto(false), setImportBoard(null))} />
          ) : null}
          {importing ? (
            <ImportDialog
              onClose={() => setImporting(false)}
              onImport={doImport}
              onPasteCsv={() =>
                setCsv(() => (text: string) => doImport({ kind: "csv", text, name: "Imported data" }))
              }
            />
          ) : null}
          </Suspense>
          <Suspense fallback={null}>
            {confirmTpl ? (
              <ReplaceConfirm
                onCancel={() => setConfirmTpl(null)}
                onReplace={() => {
                  const f = confirmTpl;
                  setConfirmTpl(null);
                  f();
                }}
              />
            ) : null}
          </Suspense>
        </div>
      </BridgeCtx.Provider>
    </ShellCtx.Provider>
  );
}
