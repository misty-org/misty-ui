// Comments on a page: threads anchored to words, in the page's side panel.
import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, MessageSquare, RotateCcw, Send, Trash2 } from "lucide-react";
import type * as Y from "yjs";
import {
  addMessage,
  commentsRoot,
  createThread,
  deleteThread,
  insertMention,
  mentionQuery,
  mentionsIn,
  newThreadId,
  setResolved,
  useThreads,
  viewMentions,
  type Message,
  type Thread,
} from "../canvas/editor/lib/comments";
import { createStore, useStore } from "../canvas/editor/lib/store";
import { peopleRef } from "../canvas/editor/lib/people";
import type { CanvasUser } from "../canvas/ui/index";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  ChoiceGroup,
  EmptyState,
  IconButton,
  Pressable,
  SuggestionItem,
  SuggestionPopup,
  Text,
  Textarea,
  notify,
} from "../src/index";
import { rowsIn, type Range } from "./rows";

export type { Thread as PageCommentThread };

export interface PageCommentMentionEvent {
  threadId: string;
  quote: string;
  text: string;
  mentions: string[];
  labels: Record<string, string>;
}

/** The thread that is open in the panel. */
export const activeThread = createStore<string | null>(null);

/** Starts a thread on a range and opens it. Returns its id. */
export function startThread(editor: Editor, doc: Y.Doc, range: Range): string {
  const { state } = editor;
  const id = newThreadId();
  const quote = state.doc.textBetween(range.from, range.to, " ", " ").trim();
  createThread(doc, id, quote);
  const type = state.schema.marks.commentMark!;
  const tr = state.tr;
  const whole = state.doc.resolve(range.from).nodeAfter?.type.name === "row";
  const ranges = whole
    ? rowsIn(state.doc, range).map(({ pos, node }) => ({
        from: pos + 2,
        to: pos + 1 + node.child(0).nodeSize - 1,
      }))
    : [range];
  for (const { from, to } of ranges) {
    if (to > from) tr.addMark(from, to, type.create({ threadId: id }));
  }
  if (tr.docChanged) editor.view.dispatch(tr);
  activeThread.set(id);
  return id;
}

function unmark(editor: Editor, id: string) {
  if (!editor.isEditable) return;
  const tr = editor.state.tr;
  editor.state.doc.descendants((node, pos) => {
    for (const mark of node.marks) {
      if (mark.type.name === "commentMark" && mark.attrs.threadId === id) {
        tr.removeMark(pos, pos + node.nodeSize, mark);
      }
    }
  });
  if (tr.docChanged) editor.view.dispatch(tr.setMeta("addToHistory", false));
}

/** A thread nobody wrote in leaves no trace. */
export function dropEmpty(editor: Editor, doc: Y.Doc, id: string | null) {
  if (!id) return;
  const messages = commentsRoot(doc).get(id)?.get("messages") as Y.Array<unknown> | undefined;
  if (messages?.length) return;
  unmark(editor, id);
  deleteThread(doc, id);
}

/** How many threads are open. */
export const useOpenThreads = (doc: Y.Doc) =>
  useThreads(doc).filter((thread) => !thread.resolved && thread.messages.length).length;

const when = (at: number) => {
  const minutes = Math.round((Date.now() - at) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
  return new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const usePeople = () => {
  const people = peopleRef.current;
  useSyncExternalStore(
    (change) => people?.subscribe(change) ?? (() => {}),
    () => people?.version.get() ?? 0,
  );
  return people;
};

function Face({ id, name }: { id: string; name: string }) {
  const people = usePeople();
  return (
    <Avatar size="xs" aria-hidden>
      <AvatarImage src={people?.get(id, name).avatar} alt="" />
      <AvatarFallback>{people?.initialsOf(id, name) ?? name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  );
}

function Said({ message }: { message: Message }) {
  const people = usePeople();
  const name = people?.get(message.user, message.name).name ?? message.name;
  return (
    <div className="flex min-w-0 gap-2">
      <Face id={message.user} name={message.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <Text size="control" weight="medium" className="truncate">
            {name}
          </Text>
          <Text size="meta" tone="muted">
            {when(message.at)}
          </Text>
        </div>
        <Text as="p" size="control" className="break-words whitespace-pre-wrap">
          {viewMentions(
            message.text,
            message.labels,
            (id) => people?.get(id, message.labels?.[id]).name ?? message.labels?.[id] ?? "Someone",
          ).map((run, index) =>
            run.mention ? (
              <Text key={index} as="span" size="control" weight="medium">
                {run.text}
              </Text>
            ) : (
              run.text
            ),
          )}
        </Text>
      </div>
    </div>
  );
}

function Writer({
  first,
  autoFocus,
  onSend,
  onLeave,
}: {
  first: boolean;
  autoFocus: boolean;
  onSend(text: string, mentions: string[], labels: Record<string, string>): void;
  onLeave(): void;
}) {
  const people = usePeople();
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [at, setAt] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const query = mentionQuery(text, caret);
  const everyone = people?.pickable() ?? [];
  const asked = query?.query.toLowerCase() ?? "";
  const offered = query
    ? everyone.filter((person) => person.name.toLowerCase().includes(asked)).slice(0, 6)
    : [];
  useEffect(() => setAt(0), [asked]);
  const send = () => {
    const body = text.trim();
    if (!body) return;
    const mentions = mentionsIn(body, everyone);
    const labels = Object.fromEntries(
      everyone.filter((one) => mentions.includes(one.id)).map((one) => [one.id, one.name]),
    );
    onSend(body, mentions, labels);
    setText("");
  };
  const mention = (person: CanvasUser) => {
    if (!query) return;
    const next = insertMention(text, query.start, caret, person.name);
    setText(next.text);
    setCaret(next.caret);
    requestAnimationFrame(() => field.current?.setSelectionRange(next.caret, next.caret));
  };
  return (
    <div className="relative flex flex-col gap-1.5">
      {offered.length ? (
        <SuggestionPopup aria-label="People">
          {offered.map((person, index) => (
            <SuggestionItem
              key={person.id}
              icon={<Face id={person.id} name={person.name} />}
              label={person.name}
              detail={person.detail}
              selected={index === at}
              onPointerMove={() => setAt(index)}
              onClick={() => mention(person)}
            />
          ))}
        </SuggestionPopup>
      ) : null}
      <Textarea
        ref={field}
        autoFocus={autoFocus}
        rows={first ? 2 : 1}
        aria-label={first ? "Comment" : "Reply"}
        placeholder={first ? "Write a comment" : "Reply"}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setCaret(event.target.selectionStart);
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (offered.length) {
            const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
            if (step) {
              event.preventDefault();
              return setAt((at + step + offered.length) % offered.length);
            }
            if (event.key === "Enter" || event.key === "Tab") {
              event.preventDefault();
              return mention(offered[at] ?? offered[0]!);
            }
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onLeave();
          }
        }}
      />
      {text.trim() ? (
        <div className="flex justify-end">
          <Button size="sm" variant="primary" onClick={send}>
            {first ? "Comment" : "Reply"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Card({
  thread,
  open,
  canChange,
  onOpen,
  onLeave,
  onSend,
  onResolve,
  onDelete,
  onSendToAgent,
}: {
  thread: Thread;
  open: boolean;
  canChange: boolean;
  onOpen(): void;
  onLeave(): void;
  onSend(text: string, mentions: string[], labels: Record<string, string>): void;
  onResolve(resolved: boolean): void;
  onDelete(): void;
  onSendToAgent?(): void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [open]);
  return (
    <article
      ref={ref}
      aria-label={thread.quote ? `Comments on “${thread.quote}”` : "Comments on a block"}
      data-open={open || undefined}
      className="n-thread group/thread"
    >
      <div className="flex min-h-7 items-center gap-1">
        <Pressable type="button" className="min-w-0 flex-1 text-left" onClick={onOpen}>
          <Text size="meta" tone="muted" className="n-quote truncate">
            {thread.quote || "A block"}
          </Text>
        </Pressable>
        {thread.messages.length && (canChange || onSendToAgent) ? (
          <span className="flex opacity-0 group-focus-within/thread:opacity-100 group-hover/thread:opacity-100">
            {onSendToAgent ? (
              <IconButton size="sm" label="Send to agent" onClick={onSendToAgent}>
                <Send />
              </IconButton>
            ) : null}
            {canChange ? (
              <>
                <IconButton
                  size="sm"
                  label={thread.resolved ? "Open again" : "Resolve"}
                  onClick={() => onResolve(!thread.resolved)}
                >
                  {thread.resolved ? <RotateCcw /> : <Check />}
                </IconButton>
                <IconButton size="sm" label="Delete the thread" onClick={onDelete}>
                  <Trash2 />
                </IconButton>
              </>
            ) : null}
          </span>
        ) : null}
      </div>
      {thread.messages.map((message, index) => (
        <Said key={`${message.at}:${index}`} message={message} />
      ))}
      {canChange && (open || !thread.messages.length) ? (
        <Writer first={!thread.messages.length} autoFocus onSend={onSend} onLeave={onLeave} />
      ) : null}
    </article>
  );
}

type PageCommentFilter = "open" | "resolved" | "all";

/** What the comments panel holds. The app puts it in the page's end column. */
export function PageComments({
  editor,
  doc,
  user,
  onSendToAgent,
  onMention,
}: {
  editor: Editor;
  doc: Y.Doc;
  user: { id: string; name: string; color: string };
  onSendToAgent?(thread: Thread): void;
  onMention?(event: PageCommentMentionEvent): void;
}) {
  const threads = useThreads(doc);
  const active = useStore(activeThread);
  const [filter, setFilter] = useState<PageCommentFilter>("open");
  // Leaving a thread nobody wrote in, or closing the panel, takes it away.
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current && last.current !== active) dropEmpty(editor, doc, last.current);
    last.current = active;
  }, [active, doc, editor]);
  useEffect(
    () => () => {
      if (!editor.isDestroyed) dropEmpty(editor, doc, activeThread.get());
      activeThread.set(null);
    },
    [doc, editor],
  );
  const order = new Map<string, number>();
  editor.state.doc.descendants((node, pos) => {
    for (const mark of node.marks) {
      const id = String(mark.attrs.threadId ?? "");
      if (mark.type.name === "commentMark" && !order.has(id)) order.set(id, pos);
    }
  });
  const nonEmpty = threads.filter((thread) => thread.messages.length > 0);
  const openCount = nonEmpty.filter((thread) => !thread.resolved).length;
  const doneCount = nonEmpty.filter((thread) => thread.resolved).length;
  const shown = threads
    .filter((thread) => {
      if (thread.id === active) return true;
      if (filter === "all") return true;
      return filter === "resolved" ? thread.resolved : !thread.resolved;
    })
    .sort(
      (a, b) =>
        (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity) || a.createdAt - b.createdAt,
    );
  const show = (id: string) => {
    activeThread.set(id);
    const mark = editor.view.dom.querySelector(`[data-thread="${CSS.escape(id)}"]`);
    mark?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="flex min-h-full flex-col gap-2 p-2">
      <ChoiceGroup
        label="Filter comments"
        size="sm"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "open", label: openCount ? `Open (${openCount})` : "Open" },
          { value: "resolved", label: doneCount ? `Resolved (${doneCount})` : "Resolved" },
          { value: "all", label: nonEmpty.length ? `All (${nonEmpty.length})` : "All" },
        ]}
      />
      {shown.length ? (
        shown.map((thread) => (
          <Card
            key={thread.id}
            thread={thread}
            open={thread.id === active}
            canChange={editor.isEditable}
            onOpen={() => show(thread.id)}
            onLeave={() => {
              activeThread.set(null);
              editor.commands.focus();
            }}
            onSend={(text, mentions, labels) => {
              addMessage(doc, thread.id, {
                user: user.id,
                name: user.name,
                color: user.color,
                text,
                mentions,
                labels,
              });
              if (mentions.length && onMention) {
                onMention({ threadId: thread.id, quote: thread.quote, text, mentions, labels });
              }
            }}
            onResolve={(next) => {
              setResolved(doc, thread.id, next);
              if (next && thread.id === active) activeThread.set(null);
              notify({
                message: next ? "Thread resolved" : "Thread open again",
                action: { label: "Undo", onSelect: () => setResolved(doc, thread.id, !next) },
              });
            }}
            onDelete={() => {
              const kept = commentsRoot(doc).get(thread.id)?.clone();
              deleteThread(doc, thread.id);
              if (thread.id === active) activeThread.set(null);
              notify({
                message: "Thread deleted",
                action: {
                  label: "Undo",
                  onSelect: () => {
                    if (kept) commentsRoot(doc).set(thread.id, kept);
                  },
                },
              });
            }}
            onSendToAgent={onSendToAgent ? () => onSendToAgent(thread) : undefined}
          />
        ))
      ) : (
        <EmptyState
          icon={MessageSquare}
          title={
            filter === "resolved"
              ? "Nothing resolved yet"
              : filter === "open"
                ? "No open comments"
                : "No comments"
          }
          line="Pick some words on the page, then choose Comment."
        />
      )}
    </div>
  );
}
