// The page editor: its icon and title, its blocks, and everything that works on them.
import { Extension, type AnyExtension, type Editor } from "@tiptap/core";
import Collaboration, { isChangeOrigin } from "@tiptap/extension-collaboration";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { EditorContent, useEditor } from "@tiptap/react";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import { SmilePlus } from "lucide-react";
import { Awareness } from "y-protocols/awareness";
import type * as Y from "yjs";
import "../canvas/ui/tokens.css";
import "../canvas/editor/styles/app.css";
import "./page.css";
import { DB_ORIGIN } from "../canvas/database/model";
import { ShellCtx } from "../canvas/editor/components/overlay";
import { caretClampPlugin } from "../canvas/editor/editor/carets";
import { blockActions } from "../canvas/editor/editor/chart/actions";
import { carets } from "../canvas/editor/editor/extensions";
import { deferFirstRender, renderContent } from "../canvas/editor/editor/firstrender";
import { linkPlugins } from "../canvas/editor/editor/late";
import { openLinkActions } from "../canvas/editor/editor/linkstate";
import { setApiHandler } from "../canvas/editor/lib/api_fetch";
import { assetVersion, resolveAsset, setAssetResolver } from "../canvas/editor/lib/assets";
import { exportBoardText } from "../canvas/editor/lib/boardexport";
import { BridgeCtx, setBridge, type Bridge } from "../canvas/editor/lib/bridge";
import { useThreads } from "../canvas/editor/lib/comments";
import { serverIcons } from "../canvas/editor/lib/icons";
import { META_ORIGIN, metaMap, setMeta } from "../canvas/editor/lib/meta";
import { People, peopleRef, setPeople } from "../canvas/editor/lib/people";
import { pickFile } from "../canvas/editor/lib/pickfile";
import { usePeers } from "../canvas/editor/lib/presence";
import { toastStore, useStore } from "../canvas/editor/lib/store";
import { setUnfurler } from "../canvas/editor/lib/unfurl";
import type { BlockEnv, CanvasUser, Role } from "../canvas/ui/index";
import { Button, EmojiPicker, Pressable, cn, notify, useTouch } from "../src/index";
import { LinkPop, PickBar, TableTools, UrlPop, type UrlAsked } from "./bar";
import { Clipboard, loadMarkdown, pastedLink } from "./clipboard";
import { activeThread, dropEmpty, startThread } from "./comments";
import { PageFind, type Asking } from "./find";
import { Handles } from "./handles";
import { PageCtx, type PageApi, type PageHost } from "./host";
import { Keys, showRow } from "./keys";
import { AskList, askers, linkOffers, type Asked } from "./offers";
import { startPage } from "./open";
import { PageOutline } from "./outline";
import { chosen, isBlankRow, pickRows, picks, reach, type Range } from "./rows";
import { PAGE_FIELD, pageSchema } from "./schema";
import { TouchBar } from "./touch";
import { pageViews } from "./views";

export interface PageEditorProps {
  doc: Y.Doc;
  /** Who else is here; without it the page is opened alone. */
  awareness?: Awareness;
  user: { id: string; name: string; color: string; avatar?: string | null };
  editable: boolean;
  file: { id: string; name: string };
  host: PageHost;
  /** The page's own emoji, kept with it in the Library. */
  icon?: string;
  onIcon?(emoji: string): void;
  /** What shows when there is no emoji: a notebook's glyph, for instance. */
  mark?: ReactNode;
  /** Right under the title: the pages of a notebook, what links here. */
  under?: ReactNode;
  /** Shown for a version of the page, which has no title field, menus or carets of its own. */
  preview?: boolean;
  /** Whether the text runs the width of the window. */
  wide?: boolean;
  onReady?(api: PageApi | null): void;
  /** Asked when a thread opens, so the app shows its comments panel. */
  onThread?(id: string): void;
  /** Asked when the person sends selected page text directly to an agent draft. */
  onSendToAgent?(selectedText: string): void;
}

/** Keeps the host's identity while its functions change with every render. */
function useHost(host: PageHost): PageHost {
  const latest = useRef(host);
  latest.current = host;
  const has = [!!host.members, !!host.unfurl, !!host.create, !!host.copyLink, !!host.math];
  return useMemo<PageHost>(() => {
    const now = () => latest.current;
    return {
      upload: (file, onProgress) => now().upload(file, onProgress),
      members: has[0] ? (query) => now().members!(query) : undefined,
      resolveAsset: (src) => now().resolveAsset?.(src) ?? null,
      unfurl: has[1] ? (url) => now().unfurl!(url) : undefined,
      linkClick: (url) => now().linkClick(url),
      api: (url, init) => now().api?.(url, init) ?? null,
      items: host.items,
      File: host.File,
      open: (id, block) => now().open(id, block),
      create: has[2] ? (kind) => now().create!(kind) : undefined,
      copyLink: has[3] ? (block) => now().copyLink!(block) : undefined,
      emoji: host.emoji,
      math: has[4] ? (tex) => now().math!(tex) : undefined,
    };
  }, [host.items, host.File, host.emoji, ...has]);
}

const clicks = (host: () => PageHost) =>
  Extension.create({
    name: "pageClicks",
    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        caretClampPlugin(),
        ...linkPlugins(editor),
        new Plugin({
          key: new PluginKey("pageClicks"),
          props: {
            handleClick(_view, pos, event) {
              const link = (event.target as HTMLElement | null)?.closest?.("a[href]");
              if (!link || event.button !== 0) return false;
              if (editor.isEditable && !(event.metaKey || event.ctrlKey)) {
                return openLinkActions(editor, pos);
              }
              host().linkClick(link.getAttribute("href") ?? "");
              return true;
            },
            handleDOMEvents: {
              // The app opens links itself; the window never follows one.
              click: (_view, event) => {
                if ((event.target as HTMLElement | null)?.closest?.("a[href]")) {
                  event.preventDefault();
                }
                return false;
              },
            },
          },
        }),
      ];
    },
  });

function useTitle(doc: Y.Doc): string {
  return useSyncExternalStore(
    useCallback(
      (change: () => void) => {
        const meta = metaMap(doc);
        meta.observe(change);
        return () => meta.unobserve(change);
      },
      [doc],
    ),
    () => String(metaMap(doc).get("title") ?? ""),
  );
}

export function PageEditor(props: PageEditorProps) {
  const { doc, editable, preview = false } = props;
  const touch = useTouch();
  const role: Role = editable ? "edit" : "view";
  const host = useHost(props.host);
  const hostNow = useRef(host);
  hostNow.current = host;
  const rootRef = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [urlAsked, setUrlAsked] = useState<UrlAsked | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const keys = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const onThread = useRef(props.onThread);
  onThread.current = props.onThread;

  const { id, name, color, avatar } = props.user;
  const me = useMemo<CanvasUser>(
    () => ({ id, name, color, ...(avatar ? { avatar } : {}) }),
    [id, name, color, avatar],
  );
  // A page opened alone, or an older version, has nobody else in it.
  const alone = useMemo(() => new Awareness(doc), [doc]);
  useEffect(() => () => alone.destroy(), [alone]);
  const awareness = props.awareness ?? alone;
  // The document has its blocks before the editor looks at it, so its first screen is the page.
  useMemo(() => startPage(doc), [doc]);

  const people = useMemo(() => {
    const made = new People({ members: host.members, me }, doc);
    setPeople(made);
    return made;
  }, [host, doc, me]);
  useEffect(() => {
    setPeople(people);
    return () => {
      if (peopleRef.current === people) setPeople(null);
    };
  }, [people]);
  const known = useSyncExternalStore(people.version.subscribe, people.version.get);
  const peers = usePeers(awareness);
  useEffect(() => {
    people.setPeers(
      peers
        .filter((peer) => !peer.me)
        .map((peer) => ({
          id: peer.id,
          name: peer.name,
          color: peer.color,
          avatar: peer.avatar ?? undefined,
        })),
    );
  }, [people, peers]);

  const extensions = useMemo<AnyExtension[]>(
    () => [
      ...pageSchema(pageViews),
      Collaboration.configure({
        document: doc,
        field: PAGE_FIELD,
        ySyncOptions: deferFirstRender(),
      }),
      ...(preview ? [] : [carets({ awareness, role, me })]),
      Keys,
      Clipboard.configure({
        names: { file: (file) => hostNow.current.items.get(file)?.title ?? "Page" },
      }),
      clicks(() => hostNow.current),
      ...askers(
        () => hostNow.current,
        (kind, editor, at) => {
          editor.view.dispatch(editor.state.tr.delete(at.from, at.to));
          const box = editor.view.coordsAtPos(at.from);
          setUrlAsked({ kind, at: { from: at.from, to: at.from }, rect: box });
        },
        setAsked,
        keys,
      ),
    ],
    // A new name or role reaches the open editor without starting it again.
    [doc, awareness, preview],
  );
  const editor = useEditor(
    {
      extensions,
      editable,
      immediatelyRender: true,
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: {
          class: "n-body",
          "aria-label": "Page",
          spellcheck: preview ? "false" : "true",
        },
      },
    },
    [extensions],
  );
  useLayoutEffect(() => {
    if (editor) renderContent(editor);
  }, [editor]);
  useEffect(() => {
    if (editor.isEditable !== editable) editor.setEditable(editable);
  }, [editor, editable]);

  // One undo for the text, the databases' cells and the title.
  const undoManager = useMemo(
    () =>
      (yUndoPluginKey.getState(editor.state) as { undoManager?: Y.UndoManager } | undefined)
        ?.undoManager,
    [editor],
  );
  useEffect(() => {
    if (!undoManager) return;
    undoManager.addToScope([doc.getMap("meta"), doc.getMap("databases")]);
    undoManager.trackedOrigins.add(META_ORIGIN);
    undoManager.trackedOrigins.add(DB_ORIGIN);
  }, [undoManager, doc]);

  const openThread = useCallback(
    (thread: string) => {
      const found = doc.getMap<Y.Map<unknown>>("comments").get(thread);
      if (preview || !found || found.get("resolved")) return;
      activeThread.set(thread);
      onThread.current?.(thread);
    },
    [doc, preview],
  );
  const comment = useCallback(
    (range: Range) => {
      if (preview) return;
      dropEmpty(editor, doc, activeThread.get());
      onThread.current?.(startThread(editor, doc, range));
    },
    [doc, editor, preview],
  );

  const assets = useStore(assetVersion);
  const env = useMemo<BlockEnv>(
    () => ({
      role,
      me,
      users: people.pickable(),
      person: (user) => people.get(user),
      compact: touch,
      toast: (message, action) =>
        notify({ message, action: action && { label: action.label, onSelect: action.run } }),
      upload: host.upload,
      resolveAsset: (src) => resolveAsset(src),
      undoManager,
      exportBoard: exportBoardText,
      icons: serverIcons,
      ...(editable
        ? blockActions(
            editor,
            doc,
            () => people.pickable(),
            (message) => notify({ message }),
          )
        : {}),
    }),
    [role, me, people, known, touch, host, undoManager, editable, editor, doc, assets],
  );
  const bridge = useMemo<Bridge>(
    () => ({
      doc,
      awareness,
      env,
      session: {
        role,
        user: props.user,
        file: props.file,
        hostName: "Misty",
        host,
        importFormats: [],
      },
      importCsv: (onCsv) => pickFile(".csv,text/csv", (file) => void file.text().then(onCsv)),
      promptUrl: () => {},
      pickFile,
      upload: host.upload,
      openThread,
      linkClick: host.linkClick,
    }),
    [doc, awareness, env, host, role, openThread, props.file.id, me],
  );
  // Commands reach the page in use through one shared bridge; the last page touched has it.
  const connect = useCallback(() => {
    setBridge(bridge);
    setPeople(people);
    setAssetResolver(host.resolveAsset ?? null);
    setUnfurler(host.unfurl ? { preview: host.unfurl } : null);
    setApiHandler((url, init) => host.api?.(url, init) ?? null);
  }, [bridge, people, host]);
  useMemo(connect, [connect]);
  useEffect(connect, [connect]);

  useEffect(() => {
    if (preview) return;
    // Blocks tell the person things through the canvas's own notices; they show in Misty's.
    return toastStore.subscribe(() => {
      const told = toastStore.get();
      if (!told) return;
      toastStore.set(null);
      const { text, action } = told;
      notify({ message: text, action: action && { label: action.label, onSelect: action.run } });
    });
  }, [preview]);
  useEffect(() => void loadMarkdown().catch(() => undefined), []);

  // Others see who is typing.
  useEffect(() => {
    if (preview) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const typed = ({ transaction }: { transaction: Transaction }) => {
      if (!transaction.docChanged || isChangeOrigin(transaction)) return;
      if (!awareness.getLocalState()?.typing) awareness.setLocalStateField("typing", true);
      clearTimeout(timer);
      timer = setTimeout(() => awareness.setLocalStateField("typing", false), 1500);
    };
    editor.on("transaction", typed);
    return () => {
      editor.off("transaction", typed);
      clearTimeout(timer);
    };
  }, [editor, awareness, preview]);

  // A pasted web address offers what else it can be.
  const pasted = useStore(pastedLink);
  useEffect(() => () => pastedLink.set(null), []);
  const offered = useMemo<Asked | null>(() => {
    if (!pasted || !editable || editor.isDestroyed) return null;
    const at = { from: pasted.from, to: pasted.to };
    if (at.to > editor.state.doc.content.size) return null;
    const box = editor.view.coordsAtPos(at.from);
    return {
      label: "Paste as",
      items: linkOffers(pasted),
      rect: new DOMRect(box.left, box.top, 0, box.bottom - box.top),
      pick: (offer) => {
        pastedLink.set(null);
        offer.run(editor, at);
      },
      close: () => pastedLink.set(null),
    };
  }, [pasted, editable, editor]);

  const find = useCallback(
    (replace = false) => {
      const { selection, doc: page } = editor.state;
      const text = selection.empty ? "" : page.textBetween(selection.from, selection.to, "\n");
      const usable = text && !text.includes("\n") && text.length <= 200 ? text : "";
      setAsking((was) => ({
        text: usable,
        replace: replace && editor.isEditable,
        turn: (was?.turn ?? 0) + 1,
      }));
    },
    [editor],
  );
  useEffect(() => {
    if (preview) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey) return;
      const isFind = event.code === "KeyF";
      const isReplaceKey = event.code === "KeyH" && !event.altKey && editable;
      if (!isFind && !isReplaceKey) return;
      const root = rootRef.current;
      if (
        !root ||
        !root.isConnected ||
        !root.getClientRects().length ||
        root.closest('[hidden],[inert],[aria-hidden="true"],[data-tab-kept]')
      )
        return;
      const el =
        event.target instanceof Element
          ? event.target
          : document.activeElement instanceof Element
            ? document.activeElement
            : null;
      if (el && !root.contains(el)) {
        if (
          el.closest(
            '.n-root,.cm-editor,.xterm,[data-private-editor],[data-misty-editor],[data-chat-find-root],[data-artifact-find],[data-browser-shortcuts],[role="dialog"],[role="alertdialog"],[role="menu"]',
          )
        )
          return;
        const myPane = root.closest("[data-workspace-pane]");
        if (myPane) {
          const targetPane = el.closest("[data-workspace-pane]");
          if (targetPane && targetPane !== myPane) return;
          if (!targetPane) {
            const focusedPane = document.querySelector(
              '[data-workspace-pane][data-pane-focused="true"]',
            );
            if (focusedPane && focusedPane !== myPane) return;
          }
        }
      }
      event.preventDefault();
      event.stopPropagation();
      find(isReplaceKey || (event.altKey && editable));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editable, find, preview]);
  const onReady = useRef(props.onReady);
  onReady.current = props.onReady;
  useEffect(() => {
    onReady.current?.({
      editor,
      find,
      showBlock: (block) => showRow(editor, block),
      showThread: openThread,
      comment: () => {
        const range = chosen(editor.state);
        const { from, to, empty } = editor.state.selection;
        if (empty || picks.getState(editor.state)) return range ? comment(range) : undefined;
        comment({ from, to });
      },
    });
    return () => onReady.current?.(null);
  }, [editor, find, openThread, comment]);

  const context = useMemo(() => ({ host, role, editable }), [host, role, editable]);
  const shell = useMemo(() => ({ root: layer, compact: touch }), [layer, touch]);
  const threads = useThreads(doc);
  const active = useStore(activeThread);
  const marks = threads
    .filter((thread) => !thread.resolved)
    .map(({ id: thread }) => {
      const strong = thread === active ? "var(--n-thread-now)" : "var(--n-thread)";
      return `.n-body [data-thread="${CSS.escape(thread)}"]{background:${strong};cursor:pointer}`;
    })
    .join("");

  // A drag across several blocks picks the blocks themselves.
  const settle = () =>
    setTimeout(() => {
      if (editor.isDestroyed || !editable || picks.getState(editor.state)) return;
      const pick = reach(editor.state);
      if (pick) pickRows(editor, pick);
    });
  const writeAtEnd = () => {
    if (!editable) return;
    const page = editor.state.doc;
    const chain = editor.chain();
    if (isBlankRow(page.lastChild)) chain.setTextSelection(page.content.size - 2);
    else {
      chain
        .insertContentAt(page.content.size, { type: "row", content: [{ type: "line" }] })
        .setTextSelection(page.content.size + 2);
    }
    chain.focus().run();
  };
  return (
    <PageCtx.Provider value={context}>
      <BridgeCtx.Provider value={bridge}>
        <ShellCtx.Provider value={shell}>
          <div
            ref={rootRef}
            className="n-root misty-canvas-root"
            data-wide={props.wide || undefined}
            data-touch={touch || undefined}
            data-readonly={!editable || undefined}
            onPointerDownCapture={connect}
            onFocusCapture={connect}
            onKeyDown={(event) => {
              if (event.defaultPrevented || preview || !(event.metaKey || event.ctrlKey)) return;
              if (event.code === "KeyF" && !event.shiftKey) {
                event.preventDefault();
                event.stopPropagation();
                find(event.altKey && editable);
              }
              if (event.code === "KeyH" && !event.altKey && !event.shiftKey && editable) {
                event.preventDefault();
                event.stopPropagation();
                find(true);
              }
              if (event.code === "KeyM" && event.shiftKey && editable) {
                event.preventDefault();
                const { from, to, empty } = editor.state.selection;
                const range = chosen(editor.state);
                if (!empty && !picks.getState(editor.state)) comment({ from, to });
                else if (range) comment(range);
              }
            }}
          >
            {marks ? <style>{marks}</style> : null}
            <Handles editor={editor} frame={frame} onComment={comment}>
              {preview ? null : <PageOutline editor={editor} frame={frame} />}
              <div className="n-column" onMouseUp={settle}>
                <Head
                  doc={doc}
                  host={host}
                  editable={editable}
                  icon={props.icon}
                  mark={props.mark}
                  onIcon={props.onIcon}
                  onDown={() => editor.chain().setTextSelection(2).focus().run()}
                />
                {props.under}
                <EditorContent editor={editor} />
                <div className="n-end" onClick={writeAtEnd} />
              </div>
              {preview ? null : (
                <>
                  <PickBar
                    editor={editor}
                    onComment={comment}
                    onSendToAgent={props.onSendToAgent}
                  />
                  <TableTools editor={editor} frame={frame} />
                </>
              )}
            </Handles>
            {asking ? (
              <PageFind
                editor={editor}
                doc={doc}
                asking={asking}
                frame={frame}
                onClose={() => setAsking(null)}
              />
            ) : null}
            {touch && editable && !preview ? (
              <TouchBar editor={editor} onComment={comment} />
            ) : null}
            {preview ? null : <LinkPop editor={editor} />}
            {urlAsked ? (
              <UrlPop editor={editor} asked={urlAsked} onClose={() => setUrlAsked(null)} />
            ) : null}
            <AskList asked={asked ?? offered} keys={keys} />
            <div ref={setLayer} className="n-layer" />
          </div>
        </ShellCtx.Provider>
      </BridgeCtx.Provider>
    </PageCtx.Provider>
  );
}

function Head({
  doc,
  host,
  editable,
  icon,
  mark,
  onIcon,
  onDown,
}: {
  doc: Y.Doc;
  host: PageHost;
  editable: boolean;
  icon?: string;
  mark?: ReactNode;
  onIcon?(emoji: string): void;
  onDown(): void;
}) {
  const title = useTitle(doc);
  // Only a page that is new when it opens asks for its name first.
  const [fresh] = useState(() => !title);
  const pick = editable ? onIcon : undefined;
  const face = icon ? <span className="n-icon-face">{icon}</span> : mark;
  const picker = (child: ReactElement) => (
    <EmojiPicker
      side="bottom"
      align="start"
      sections={host.emoji.sections}
      search={host.emoji.search}
      onPick={(emoji) => pick?.(emoji)}
    >
      {child}
    </EmojiPicker>
  );
  return (
    <header className="n-head">
      {face ? (
        pick ? (
          picker(
            <Pressable type="button" className="n-icon" aria-label="Change the icon">
              {face}
            </Pressable>,
          )
        ) : (
          <div className="n-icon">{face}</div>
        )
      ) : null}
      {pick ? (
        <div className={cn("n-head-tools", !face && "n-head-bare")}>
          {icon ? (
            <Button variant="quiet" size="sm" onClick={() => pick("")}>
              Remove icon
            </Button>
          ) : (
            picker(
              <Button variant="quiet" size="sm" icon={SmilePlus}>
                Add icon
              </Button>,
            )
          )}
        </div>
      ) : (
        <div className="n-head-tools" />
      )}
      {editable ? (
        <textarea
          className="n-title"
          rows={1}
          aria-label="Title"
          placeholder="Untitled"
          value={title}
          autoFocus={fresh}
          onChange={(event) => setMeta(doc, { title: event.target.value.replaceAll("\n", " ") })}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            const field = event.currentTarget;
            const end = field.selectionStart === field.value.length;
            if (event.key !== "Enter" && !(event.key === "ArrowDown" && end)) return;
            event.preventDefault();
            onDown();
          }}
        />
      ) : (
        <h1 className="n-title">{title || "Untitled"}</h1>
      )}
    </header>
  );
}
