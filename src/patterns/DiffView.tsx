import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  parseDiffFromFile,
  parsePatchFiles,
  registerCustomCSSVariableTheme,
  type DiffLineAnnotation,
  type FileDiffMetadata,
  type Hunk,
} from "@pierre/diffs";
import { FileDiff } from "@pierre/diffs/react";

import { cn } from "../class_names";
import { Button, type ButtonVariant } from "../controls/Button";
import { ListRow } from "../display/ListRow";
import { StateMark } from "../display/StateMark";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { uiPx } from "../lib/ui_scale";
import { ChannelMessage, ChannelMessageText } from "./channel/ChannelMessage";
import { MessageComposer, MessageComposerSend } from "./MessageComposer";
import { ToolLines, ToolPath } from "./ToolTimeline";
import "./diff_view.css";

const mistyDiffTheme = "misty";

registerCustomCSSVariableTheme(mistyDiffTheme, {
  foreground: "var(--misty-theme-text)",
  background: "var(--misty-theme-bg)",
  "token-keyword": "var(--misty-theme-text-bright)",
  "token-function": "var(--misty-theme-text-bright)",
  "token-constant": "var(--misty-theme-text-bright)",
  "token-parameter": "var(--misty-theme-text)",
  "token-string": "color-mix(in srgb, var(--misty-theme-text) 82%, var(--misty-theme-text-muted))",
  "token-string-expression":
    "color-mix(in srgb, var(--misty-theme-text) 82%, var(--misty-theme-text-muted))",
  "token-comment": "var(--misty-theme-text-muted)",
  "token-punctuation": "var(--misty-theme-text)",
  "token-link": "var(--misty-theme-text-bright)",
  "token-inserted": "var(--tone-added)",
  "token-deleted": "var(--tone-failed)",
});

/** Which side of a diff a line number counts on: the file before the change, or after it. */
export type DiffSide = "old" | "new";

/** One line of a diff, by its side and its number on that side. */
export interface DiffLineRef {
  side: DiffSide;
  line: number;
}

/** A diff's input: the file before and after (null where it didn't exist), or a unified patch. */
export type DiffInput =
  | { path: string; previousPath?: string; before: string | null; after: string | null }
  | { patch: string; path?: string };

/** One comment on a line. */
export interface DiffComment {
  id: string;
  at: DiffLineRef;
  name: string;
  /** Their face at 45px (an Avatar lg, or an AgentFace). */
  face?: ReactNode;
  /** When it was said, as the header reads it: "Today at 3:45 PM". */
  time: string;
  /** The same moment as an ISO string. */
  dateTime: string;
  timeFull?: string;
  text: string;
}

/** A line another branch also changes: it will collide on merge. */
export interface DiffConflict {
  at: DiffLineRef;
  /** What collides, in plain words: "ana/b1 changes this line too". */
  label: string;
}

/** One action on a hunk, such as Accept or Revert. */
export interface DiffHunkAction {
  label: string;
  variant?: ButtonVariant;
  onSelect(hunk: number): void;
}

/** One file in a change, for DiffFileList. */
export interface DiffFile {
  path: string;
  previousPath?: string;
  added?: number;
  removed?: number;
  /** Another branch changes it too: an amber dot at the row's end. */
  conflict?: boolean;
}

export interface DiffViewProps {
  input: DiffInput;
  /** Side by side when the pane is at least `splitMinWidth` design px wide (auto), or always one way. */
  layout?: "auto" | "unified" | "split";
  /** Design px from which `auto` lays the diff side by side. Default 960. */
  splitMinWidth?: number;
  /** Long lines wrap instead of scrolling sideways. */
  wrap?: boolean;
  /** Each hunk's buttons, at its end. */
  hunkActions?: ReadonlyArray<DiffHunkAction>;
  comments?: ReadonlyArray<DiffComment>;
  /** Given, a line can be commented on from its gutter's +, and every thread takes replies. */
  onComment?(at: DiffLineRef, text: string): void;
  conflicts?: ReadonlyArray<DiffConflict>;
  /** The file's header row. Default true. */
  header?: boolean;
  /** Controls at the header's end, such as the file's own actions. */
  headerActions?: ReactNode;
  /** What shows in place of the diff, such as the artifact a pointer file names. */
  replacement?: ReactNode;
  /** Layout only. */
  className?: string;
}

type LineNote = { key: string; at: DiffLineRef; hunk?: number };

const sideOf = (side: DiffSide) => (side === "old" ? "deletions" : "additions");
const keyOf = (at: DiffLineRef) => `${at.side}:${at.line}`;

function parseInput(input: DiffInput): FileDiffMetadata | null {
  if ("patch" in input) {
    const files = parsePatchFiles(input.patch).flatMap((patch) => patch.files);
    return files.find((file) => file.name === input.path) ?? files[0] ?? null;
  }
  return parseDiffFromFile(
    input.before == null ? null : { name: input.previousPath ?? input.path, contents: input.before },
    input.after == null ? null : { name: input.path, contents: input.after },
  );
}

function countLines(diff: FileDiffMetadata) {
  return diff.hunks.reduce(
    (sum, hunk) => ({ added: sum.added + hunk.additionLines, removed: sum.removed + hunk.deletionLines }),
    { added: 0, removed: 0 },
  );
}

function hunkEnd(hunk: Hunk): DiffLineRef {
  let next = hunk.additionStart;
  let prev = hunk.deletionStart;
  let end: DiffLineRef = { side: "new", line: hunk.additionStart + Math.max(hunk.additionCount - 1, 0) };
  for (const part of hunk.hunkContent) {
    if (part.type === "context") {
      next += part.lines;
      prev += part.lines;
      continue;
    }
    end = part.additions > 0
      ? { side: "new", line: next + part.additions - 1 }
      : { side: "old", line: prev + part.deletions - 1 };
    next += part.additions;
    prev += part.deletions;
  }
  return end;
}

function hunkHolds(hunk: Hunk, at: DiffLineRef) {
  const start = at.side === "new" ? hunk.additionStart : hunk.deletionStart;
  const count = at.side === "new" ? hunk.additionCount : hunk.deletionCount;
  return at.line >= start && at.line < start + count;
}

function conflictCss(conflicts: ReadonlyArray<DiffConflict>) {
  const wash = "background-color: color-mix(in srgb, var(--tone-waiting) 16%, var(--diffs-bg));";
  return conflicts
    .map(({ at }) => {
      const n = Math.trunc(at.line);
      const selectors =
        at.side === "new"
          ? [
              `[data-additions] [data-line="${n}"]`,
              `[data-unified] [data-line="${n}"]:not([data-line-type="change-deletion"])`,
            ]
          : [
              `[data-deletions] [data-line="${n}"]`,
              `[data-unified] [data-line="${n}"][data-line-type="change-deletion"]`,
              `[data-unified] [data-alt-line="${n}"]:not([data-line-type^="change"])`,
            ];
      return `${selectors.join(",")}{${wash}}`;
    })
    .join("\n");
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * The header row over a file's diff: its path (the folder muted, the name in the text color,
 * fading when long), an amber dot while another branch changes it too, the lines it added and
 * removed in their Git colors, then its own controls. A hairline closes it. DiffView draws it;
 * use it alone only over a file shown some other way (an artifact a pointer file names).
 */
export function DiffFileHeader(props: {
  path: string;
  previousPath?: string;
  added?: number;
  removed?: number;
  conflict?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className="misty-diff-view-head">
      <OverflowFadeText className="misty-diff-view-path" full={props.previousPath ? `${props.path}, renamed from ${props.previousPath}` : props.path}>
        <ToolPath path={props.path} />
      </OverflowFadeText>
      <span className="misty-diff-view-head-end">
        {props.conflict ? <StateMark kind="waiting" label="Coming conflict" /> : null}
        <ToolLines added={props.added} removed={props.removed} />
        {props.actions}
      </span>
    </div>
  );
}

function CommentDraft(props: { onSubmit(text: string): void; onCancel(): void }) {
  const [text, setText] = useState("");
  const send = () => {
    const value = text.trim();
    if (!value) return;
    props.onSubmit(value);
    setText("");
  };
  return (
    <MessageComposer
      variant="card"
      barSize="sm"
      barLabel="Comment options"
      inputProps={{
        value: text,
        autoFocus: true,
        placeholder: "Comment on this line",
        "aria-label": "Comment",
        onChange: (event) => setText(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Escape") props.onCancel();
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            send();
          }
        },
      }}
      end={
        <>
          <Button variant="quiet" size="sm" onClick={props.onCancel}>
            Cancel
          </Button>
          <MessageComposerSend label="Comment" disabled={!text.trim()} onClick={send} />
        </>
      }
    />
  );
}

/**
 * Misty's one diff view, built on `@pierre/diffs` (diffs.com, Apache-2.0) and themed to Misty: a
 * file's changes as a unified diff, or side by side once the pane has room (`layout`), from the file
 * before and after or from a unified patch (`input`). The code is monochrome; only added and
 * removed lines take their Git tones. Each hunk ends in the caller's `hunkActions` (Accept, Revert)
 * as Misty's Buttons. Lines carry comment threads (`comments`), and with `onComment` a line's
 * gutter offers + to start one, its composer opening under the line; every thread takes replies. A
 * line another branch also changes (`conflicts`) takes the waiting tone's wash and a note under it
 * saying what collides, and its hunk and the file's header carry the amber dot. It draws no frame
 * and no scroller: put it in the pane that holds it, one per file, under a DiffFileList. A short
 * diff inside a chat's step is `CodeDiff`.
 *
 * ```tsx
 * <DiffView input={{ path: "src/a.ts", before, after }} hunkActions={[{ label: "Revert", onSelect }]} />
 * ```
 */
export function DiffView({
  input,
  layout = "auto",
  splitMinWidth = 960,
  wrap = false,
  hunkActions,
  comments,
  onComment,
  conflicts,
  header = true,
  headerActions,
  replacement,
  className,
}: DiffViewProps) {
  const [ref, width] = useWidth();
  const [draft, setDraft] = useState<DiffLineRef | null>(null);
  const diff = useMemo(() => (replacement ? null : parseInput(input)), [input, replacement]);
  const counts = useMemo(() => (diff ? countLines(diff) : undefined), [diff]);
  const split = layout === "split" || (layout === "auto" && width >= uiPx(splitMinWidth));
  const path =
    diff?.name ?? ("patch" in input ? input.path ?? "" : input.path);

  const notes = useMemo(() => {
    const byKey = new Map<string, LineNote>();
    const add = (at: DiffLineRef) => {
      const key = keyOf(at);
      if (!byKey.has(key)) byKey.set(key, { key, at });
      return byKey.get(key)!;
    };
    for (const conflict of conflicts ?? []) add(conflict.at);
    for (const comment of comments ?? []) add(comment.at);
    if (draft) add(draft);
    if (diff && hunkActions?.length) diff.hunks.forEach((hunk, index) => (add(hunkEnd(hunk)).hunk = index));
    return [...byKey.values()];
  }, [conflicts, comments, draft, diff, hunkActions]);

  const annotations = useMemo<DiffLineAnnotation<LineNote>[]>(
    () => notes.map((note) => ({ side: sideOf(note.at.side), lineNumber: note.at.line, metadata: note })),
    [notes],
  );

  const options = useMemo(
    () => ({
      theme: mistyDiffTheme,
      diffStyle: split ? ("split" as const) : ("unified" as const),
      overflow: wrap ? ("wrap" as const) : ("scroll" as const),
      disableFileHeader: true,
      lineDiffType: "word" as const,
      enableGutterUtility: Boolean(onComment),
      onGutterUtilityClick: onComment
        ? (range: { end: number; side?: "deletions" | "additions"; endSide?: "deletions" | "additions" }) =>
            setDraft({ side: (range.endSide ?? range.side) === "deletions" ? "old" : "new", line: range.end })
        : undefined,
      unsafeCSS: conflicts?.length ? conflictCss(conflicts) : undefined,
    }),
    [split, wrap, onComment, conflicts],
  );

  const renderNote = (note: LineNote) => {
    const lineConflicts = (conflicts ?? []).filter((conflict) => keyOf(conflict.at) === note.key);
    const thread = (comments ?? []).filter((comment) => keyOf(comment.at) === note.key);
    const drafting = draft && keyOf(draft) === note.key;
    const hunk = note.hunk === undefined ? undefined : diff?.hunks[note.hunk];
    const hunkConflict = hunk ? (conflicts ?? []).some((conflict) => hunkHolds(hunk, conflict.at)) : false;
    return (
      <div>
        {lineConflicts.map((conflict, index) => (
          <div key={index} className="misty-diff-note">
            <div className="misty-diff-conflict">
              <StateMark kind="waiting" label="Coming conflict" />
              <Text size="meta" tone="default">
                {conflict.label}
              </Text>
            </div>
          </div>
        ))}
        {thread.length || drafting ? (
          <div className="misty-diff-note">
            {thread.length ? (
              <div className="misty-diff-thread">
                {thread.map((comment) => (
                  <ChannelMessage
                    key={comment.id}
                    avatar={comment.face}
                    name={comment.name}
                    time={comment.time}
                    timeFull={comment.timeFull}
                    dateTime={comment.dateTime}
                  >
                    <ChannelMessageText>{comment.text}</ChannelMessageText>
                  </ChannelMessage>
                ))}
              </div>
            ) : null}
            {drafting && onComment ? (
              <CommentDraft
                onCancel={() => setDraft(null)}
                onSubmit={(text) => {
                  onComment(note.at, text);
                  setDraft(null);
                }}
              />
            ) : onComment ? (
              <div className="misty-diff-hunk-bar">
                <span className="misty-diff-hunk-bar-start" />
                <Button variant="quiet" size="sm" onClick={() => setDraft(note.at)}>
                  Reply
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        {hunk && note.hunk !== undefined && hunkActions?.length ? (
          <div className="misty-diff-note">
            <div className="misty-diff-hunk-bar">
              <span className="misty-diff-hunk-bar-start">
                {hunkConflict ? <StateMark kind="waiting" label="Coming conflict" /> : null}
              </span>
              {hunkActions.map((action) => (
                <Button
                  key={action.label}
                  variant={action.variant ?? "secondary"}
                  size="sm"
                  onClick={() => action.onSelect(note.hunk!)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <section
      ref={ref}
      aria-label={path ? `Changes to ${path}` : "Changes"}
      data-slot="diff-view"
      className={cn("misty-diff-view", className)}
    >
      {header ? (
        <DiffFileHeader
          path={path}
          previousPath={diff?.prevName}
          added={counts?.added}
          removed={counts?.removed}
          conflict={Boolean(conflicts?.length)}
          actions={headerActions}
        />
      ) : null}
      {replacement ?? (diff ? (
        <FileDiff<LineNote, undefined>
          fileDiff={diff}
          options={options}
          lineAnnotations={annotations}
          renderAnnotation={(annotation) => renderNote(annotation.metadata)}
        />
      ) : null)}
    </section>
  );
}

/** The files a unified patch changes, with the lines each added and removed, for DiffFileList. */
export function diffFilesFromPatch(patch: string): DiffFile[] {
  return parsePatchFiles(patch)
    .flatMap((parsed) => parsed.files)
    .map((file) => ({ path: file.name, previousPath: file.prevName, ...countLines(file) }));
}

/**
 * The files a branch or a turn changes, as a list to pick one from: each a ListRow with its path
 * (the folder muted) and the lines it added and removed at its end, an amber dot where another
 * branch changes it too, the open one `selected`. `renderFile` stands in for a file's row where it
 * returns something, such as a row that opens the artifact a pointer file names instead of its
 * text. A turn's own summary in a chat is `TurnChanges`.
 */
export function DiffFileList(props: {
  files: ReadonlyArray<DiffFile>;
  selected?: string;
  onSelect(path: string): void;
  renderFile?(file: DiffFile): ReactNode | null | undefined;
  /** The list's accessible name. Default "Changed files". */
  label?: string;
}) {
  return (
    <ul aria-label={props.label ?? "Changed files"} className="grid min-w-0 gap-0.5">
      {props.files.map((file) => {
        const custom = props.renderFile?.(file);
        return (
          <li key={file.path} className="min-w-0">
            {custom ?? (
              <ListRow
                label={file.path}
                selected={props.selected === file.path}
                onOpen={() => props.onSelect(file.path)}
                state={file.conflict ? { kind: "waiting", label: "Coming conflict" } : undefined}
                trailing={<ToolLines added={file.added} removed={file.removed} />}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
