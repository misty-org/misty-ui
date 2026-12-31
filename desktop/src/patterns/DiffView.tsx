import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  registerCustomCSSVariableTheme,
  type DiffLineAnnotation,
  type FileDiffMetadata,
  type SelectedLineRange,
} from "@pierre/diffs";
import { FileDiff } from "@pierre/diffs/react";

import { cn } from "../classNames";
import { Button, type ButtonVariant } from "../controls/Button";
import { Pressable } from "../controls/Pressable";
import { ListRow } from "../display/ListRow";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { FoldChevron } from "../overlays/MenuChevron";
import { uiPx } from "../lib/uiScale";
import { ToolLines, ToolPath } from "./ToolTimeline";
import type { DiffFile, DiffInput } from "@misty-ui/shared/patterns/diffInput";
import { countLines, hunkEnd, parseDiff, type DiffLineRef, type DiffSide } from "@misty-ui/shared/patterns/diffModel";

const mistyDiffTheme = "misty";

registerCustomCSSVariableTheme(mistyDiffTheme, {
  foreground: "var(--misty-theme-text)",
  background: "var(--misty-theme-bg)",
  "token-keyword": "var(--color-tone-violet)",
  "token-function": "var(--color-tone-blue)",
  "token-constant": "var(--color-tone-orange)",
  "token-parameter": "var(--color-tone-amber)",
  "token-string": "var(--color-tone-green)",
  "token-string-expression": "var(--color-tone-teal)",
  "token-comment": "var(--misty-theme-text-muted)",
  "token-punctuation": "var(--misty-theme-text-muted)",
  "token-link": "var(--color-tone-teal)",
  "token-inserted": "var(--tone-added)",
  "token-deleted": "var(--tone-failed)",
});

/** One action on a hunk, such as Revert. */
export interface DiffHunkAction {
  label: string;
  variant?: ButtonVariant;
  onSelect(hunk: number): void;
}

/** Device-backed review controls shared by a turn, Changes and Git. */
export interface DiffDisplay {
  layout: "auto" | "unified" | "split";
  onLayoutChange(layout: DiffDisplay["layout"]): void;
  wrap: boolean;
  onWrapChange(wrap: boolean): void;
  hideWhitespace: boolean;
  onHideWhitespaceChange(hide: boolean): void;
  filesCollapsed: boolean;
  colorScheme: "red-green" | "blue-orange";
}

export interface DiffViewProps {
  input: DiffInput;
  /** Side by side when the pane is at least `splitMinWidth` design px wide (auto), or always one way. */
  layout?: DiffDisplay["layout"];
  hideWhitespace?: boolean;
  colorScheme?: DiffDisplay["colorScheme"];
  /** Design px from which `auto` lays the diff side by side. Default 960. */
  splitMinWidth?: number;
  /** Long lines wrap instead of scrolling sideways. */
  wrap?: boolean;
  /** Each hunk's buttons, at its end. */
  hunkActions?: ReadonlyArray<DiffHunkAction>;
  /** A read-only review action. Receives the exact in-memory diff that was rendered. */
  onReviewHunk?: (diff: FileDiffMetadata, index: number) => void;
  /** Pull request only. The gutter plus selects a line or a drag range. */
  onReviewLines?: (range: SelectedLineRange) => void;
  lineNotes?: readonly { at: DiffLineRef; content: ReactNode }[];
  /** The file's header row. Default true. */
  header?: boolean;
  /** Controls at the header's end, such as the file's own actions. */
  headerActions?: ReactNode;
  /** What shows in place of the diff, such as a note that the file is too large to show. */
  replacement?: ReactNode;
  /** Layout only. */
  className?: string;
}

type LineNote = { at: DiffLineRef; hunk: number } | { at: DiffLineRef; content: ReactNode };

const sideOf = (side: DiffSide) => (side === "old" ? "deletions" : "additions");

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
 * fading when long), the lines it added and removed in their Git colors, then its own controls. A
 * hairline closes it. DiffView draws it; use it alone over a file shown some other way, or as the
 * row a file's diff folds under in a list of changes: with `onToggle` its path is a button led by
 * a FoldChevron that shows or hides the diff under it (`open`), as the chat's Changes pane lists
 * what an agent changed.
 */
export function DiffFileHeader(props: {
  path: string;
  previousPath?: string;
  added?: number;
  removed?: number;
  /** Optional leading icon (such as a colored file-type glyph) before the file path. */
  leading?: ReactNode;
  actions?: ReactNode;
  /** Whether the diff under it shows, with `onToggle`. */
  open?: boolean;
  /** Makes the path a button that folds the diff under it away or brings it back. */
  onToggle?(): void;
}) {
  const path = (
    <span className="flex min-w-0 flex-1 items-center gap-1.5">
      {props.leading ? <span className="flex shrink-0 items-center">{props.leading}</span> : null}
      <OverflowFadeText className="min-w-0 flex-1" full={props.previousPath ? `${props.path}, renamed from ${props.previousPath}` : props.path}>
        <ToolPath path={props.path} />
      </OverflowFadeText>
    </span>
  );
  return (
    <div className="misty-diff-view-head flex h-10 min-w-0 shrink-0 items-center gap-2 border-b border-charcoal-border px-3 text-control">
      {props.onToggle ? (
        <Pressable
          type="button"
          className="misty-diff-view-fold flex min-w-0 flex-1 items-center gap-1.5 text-left"
          aria-expanded={Boolean(props.open)}
          onClick={props.onToggle}
        >
          <Text bare tone="muted" className="flex flex-none">
            <FoldChevron open={Boolean(props.open)} />
          </Text>
          {path}
        </Pressable>
      ) : (
        path
      )}
      <span className="misty-diff-view-head-end flex shrink-0 items-center gap-2 text-meta">
        <ToolLines added={props.added} removed={props.removed} />
        {props.actions}
      </span>
    </div>
  );
}

/**
 * Misty's one diff view, built on `@pierre/diffs` (diffs.com, Apache-2.0) and themed to Misty: a
 * file's changes as a unified diff, or side by side once the pane has room (`layout`), from the file
 * before and after or from a unified patch (`input`). The code is monochrome; only added and
 * removed lines take their Git tones. Each hunk ends in the caller's `hunkActions` (Revert) as
 * Misty's Buttons. It draws no frame and no scroller: put it in the pane that holds it, one per
 * file, under a DiffFileList or its own `DiffFileHeader`. A short diff inside a chat's step is
 * `CodeDiff`.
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
  hideWhitespace = false,
  colorScheme,
  hunkActions,
  onReviewHunk,
  onReviewLines,
  lineNotes,
  header = true,
  headerActions,
  replacement,
  className,
}: DiffViewProps) {
  const [ref, width] = useWidth();
  const diff = useMemo(
    () => (replacement ? null : parseDiff(input, hideWhitespace)),
    [input, replacement, hideWhitespace],
  );
  const counts = useMemo(() => (diff ? countLines(diff) : undefined), [diff]);
  const split = layout === "split" || (layout === "auto" && width >= uiPx(splitMinWidth));
  const path =
    diff?.name ?? ("patch" in input ? input.path ?? "" : input.path);

  const notes = useMemo<LineNote[]>(() => {
    if (!diff) return [];
    const actions = hunkActions?.length || onReviewHunk
      ? diff.hunks.map((hunk, index) => ({ at: hunkEnd(hunk), hunk: index }))
      : [];
    return [...actions, ...(lineNotes ?? [])];
  }, [diff, hunkActions, onReviewHunk, lineNotes]);

  // Sibling replies share one annotation slot on a side and line.
  const annotations = useMemo(() => {
    const groups = new Map<string, DiffLineAnnotation<LineNote[]>>();
    for (const note of notes) {
      const { side, line } = note.at;
      const key = side + "/" + line;
      const group = groups.get(key);
      if (group) group.metadata.push(note);
      else groups.set(key, { side: sideOf(side), lineNumber: line, metadata: [note] });
    }
    return Array.from(groups.values());
  }, [notes]);

  const options = useMemo(
    () => ({
      theme: mistyDiffTheme,
      diffStyle: split ? ("split" as const) : ("unified" as const),
      overflow: wrap ? ("wrap" as const) : ("scroll" as const),
      disableFileHeader: true,
      lineDiffType: "word" as const,
      ...(onReviewLines ? {
        enableGutterUtility: true,
        onGutterUtilityClick: onReviewLines,
        enableLineSelection: true,
      } : {}),
    }),
    [split, wrap, onReviewLines],
  );

  const renderNote = (note: LineNote) => "content" in note ? (
    <div className="misty-diff-note grid gap-2 px-3 py-2 font-sans text-meta whitespace-normal">{note.content}</div>
  ) : (
    <div className="misty-diff-note grid gap-2 px-3 py-2 font-sans text-meta whitespace-normal">
      <div className="flex min-w-0 items-center justify-end gap-2">
        {diff && onReviewHunk ? (
          <Button onClick={() => onReviewHunk(diff, note.hunk)}>Comment on change</Button>
        ) : null}
        {hunkActions?.map((action) => (
          <Button
            key={action.label}
            variant={action.variant ?? "secondary"}
            onClick={() => action.onSelect(note.hunk)}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <section
      ref={ref}
      aria-label={path ? `Changes to ${path}` : "Changes"}
      data-slot="diff-view"
      data-diff-color-scheme={colorScheme}
      className={cn("misty-diff-view flex min-w-0 flex-col text-cream", className)}
    >
      {header ? (
        <DiffFileHeader
          path={path}
          previousPath={diff?.prevName}
          added={counts?.added}
          removed={counts?.removed}
          actions={headerActions}
        />
      ) : null}
      {replacement ?? (hideWhitespace && !diff?.hunks.length ? (
        <Text wrap size="meta" tone="muted" className="px-3 py-2">
          No changes after ignoring whitespace
        </Text>
      ) : diff ? (
        <FileDiff<LineNote[], undefined>
          fileDiff={diff}
          options={options}
          lineAnnotations={annotations}
          renderAnnotation={(annotation) => annotation.metadata.map((note, index) => (
            <div key={index}>{renderNote(note)}</div>
          ))}
        />
      ) : null)}
    </section>
  );
}

/**
 * The files a chat or a turn changes, as a list to pick one from: each a ListRow with its path
 * (the folder muted) and the lines it added and removed at its end, the open one `selected`.
 * `renderFile` stands in for a file's row where it returns something, such as a row that opens the
 * file some other way. A turn's own summary in a chat is `TurnChanges`.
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
                trailing={<ToolLines added={file.added} removed={file.removed} />}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
