// Adapted from Orca's combined-diff-toolbar.tsx and pull-request-page/files/toolbar.tsx.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import {
  Map as MapIcon,
  AlignJustify,
  Columns2,
  FoldVertical,
  PanelLeft,
  Scaling,
  MessagesSquare,
  RefreshCw,
  Pilcrow,
  UnfoldVertical,
  WrapText,
} from "lucide-react";
import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { useReviewTour, type ReviewGuideOptions } from "./GuideTour";
import { PRInlineNote } from "./PRInlineNote";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { EmptyState } from "../../feedback/StateView";
import { Progress } from "../../feedback/Progress";
import { ActionBar, type ActionBarItem } from "../../layout/ActionBar";
import { FramedBar } from "../../layout/FramedBar";
import { Separator } from "../../layout/Separator";
import { DiffFileHeader, DiffView, type DiffDisplay } from "../DiffView";
import { CombinedDiffFiles } from "./CombinedDiffFiles";
import { useCombinedDiffNavigation } from "./combined_diff_navigation";
import { type PRFileReview } from "./PRViewedCheckbox";
import {
  PRLineComment,
  PRLineActions,
  type PRLineTarget,
} from "./PRLineComment";
import "./combined_diff.css";
export type { PRLineDraft } from "./PRLineComment";
export type { PRLineNote } from "./PRViewedCheckbox";
import { shouldIgnoreTrimWhitespace } from "./source-control/diff/diff-whitespace";
import {
  largePatch,
  patchSummary,
  withoutTrimChanges,
} from "./combined_diff_display";

type Layout = DiffDisplay["layout"];
type FileChange = {
  path: string;
  previousPath?: string | null;
  added: number;
  removed: number;
  patch: string;
};
type Props = Partial<DiffDisplay> & {
  files: readonly FileChange[];
  /** Optional, scoped to one tab, owner and exact revision. */
  viewStateKey?: string;
  layout: Layout;
  onLayoutChange(next: Layout): void;
  summary?: string;
  additions?: number;
  deletions?: number;
  renderIcon?(name: string): ReactNode;
  placeholder?: ReactNode;
  review?: PRFileReview;
  reviewError?: string;
  onRefreshReview?(): void;
  /** Files which are listed by Git but have no patch, such as large untracked files. */
  missing?: number;
  guide?: ReviewGuideOptions;
};

/**
 * Drip-feeds heavy `<DiffView>` mounts one file per animation frame so switching
 * to Changes or scrolling through large diffs never blocks user input.
 */
function useDiffRenderQueue(resetKey: string) {
  const canObserve = typeof IntersectionObserver !== "undefined";
  const [ready, setReady] = useState<Set<string>>(() => new Set());
  const queueRef = useRef<string[]>([]);
  const queuedRef = useRef<Set<string>>(new Set());
  const readyRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    cancel();
    queueRef.current = [];
    queuedRef.current.clear();
    readyRef.current = new Set();
    setReady(new Set());
    return cancel;
  }, [resetKey, cancel]);

  const scheduleNext = useCallback(() => {
    if (rafRef.current !== null || timerRef.current !== null) return;
    if (queueRef.current.length === 0) return;
    const step = () => {
      rafRef.current = null;
      timerRef.current = null;
      const next = queueRef.current.shift();
      if (!next) return;
      queuedRef.current.delete(next);
      if (!readyRef.current.has(next)) {
        readyRef.current.add(next);
        startTransition(() => {
          setReady((prev) => {
            if (prev.has(next)) return prev;
            const copy = new Set(prev);
            copy.add(next);
            return copy;
          });
        });
      }
      if (queueRef.current.length > 0) {
        // Yield a macrotask between files so clicks and tab switches run first.
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          rafRef.current = requestAnimationFrame(step);
        }, 0);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const request = useCallback(
    (path: string, priority = false) => {
      if (!canObserve || readyRef.current.has(path)) return;
      if (queuedRef.current.has(path)) {
        if (priority) {
          queueRef.current = [path, ...queueRef.current.filter((p) => p !== path)];
        }
        return;
      }
      queuedRef.current.add(path);
      if (priority) queueRef.current.unshift(path);
      else queueRef.current.push(path);
      scheduleNext();
    },
    [canObserve, scheduleNext],
  );

  const isReady = useCallback(
    (path: string) => !canObserve || ready.has(path),
    [canObserve, ready],
  );

  return { isReady, request };
}

/** Mounts diff bodies asynchronously one-by-one as they enter the scroll viewport. */
const LazySectionBody = memo(function LazySectionBody({
  ready,
  onVisible,
  root,
  file,
  layout,
  wrap,
  hideWhitespace,
  colorScheme,
  review,
  onTarget,
}: {
  ready: boolean;
  onVisible(path: string): void;
  root: RefObject<HTMLDivElement | null>;
  file: FileChange;
  layout: Layout;
  wrap: boolean;
  hideWhitespace: boolean;
  colorScheme?: DiffDisplay["colorScheme"];
  review?: PRFileReview;
  onTarget(target: PRLineTarget): void;
}) {
  const canObserve = typeof IntersectionObserver !== "undefined";
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ready || !canObserve) return;
    const node = hostRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        onVisible(file.path);
      },
      { root: root.current, rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ready, canObserve, root, onVisible, file.path]);

  if (!ready) {
    const estimated = Math.min(Math.max((file.added + file.removed) * 20, 72), 420);
    return (
      <div
        ref={hostRef}
        style={{ minHeight: estimated }}
        className="flex items-start px-4 py-3"
        aria-hidden="true"
      >
        <Text size="meta" tone="muted">
          Loading diff…
        </Text>
      </div>
    );
  }

  return (
    <SectionBody
      file={file}
      layout={layout}
      wrap={wrap}
      hideWhitespace={hideWhitespace}
      colorScheme={colorScheme}
      review={review}
      onTarget={onTarget}
    />
  );
});

const SectionBody = memo(function SectionBody({
  file,
  layout,
  wrap,
  hideWhitespace,
  colorScheme,
  review,
  onTarget,
}: {
  file: FileChange;
  layout: Layout;
  wrap: boolean;
  hideWhitespace: boolean;
  colorScheme?: DiffDisplay["colorScheme"];
  review?: PRFileReview;
  onTarget(target: PRLineTarget): void;
}) {
  const [override, setOverride] = useState<string>();
  const limited =
    override !== file.patch && largePatch(file.patch, file.added, file.removed);
  const summary = limited
    ? undefined
    : patchSummary(file.patch, file.previousPath);
  const patch = useMemo(
    () =>
      limited || summary
        ? null
        : hideWhitespace
          ? withoutTrimChanges(file.patch)
          : file.patch,
    [file.patch, limited, summary, hideWhitespace],
  );
  if (limited)
    return (
      <EmptyState
        inline
        title="Large diff"
        action={{ label: "Show diff", onClick: () => setOverride(file.patch) }}
      />
    );
  if (!patch)
    return (
      <EmptyState
        inline
        title={summary ?? "Only indentation or trailing whitespace changed"}
      />
    );
  return (
    <DiffView
      header={false}
      layout={layout}
      wrap={wrap}
      colorScheme={colorScheme}
      input={{ patch, path: file.path }}
      onReviewLines={
        review?.onComment && review.files.has(file.path) && !review.pending
          ? (range) => onTarget({ path: file.path, patch: file.patch, range })
          : undefined
      }
      lineNotes={review?.comments
        .filter((note) => note.path === file.path)
        .map((note) => ({
          at: { side: note.left ? "old" : "new", line: note.line },
          content: <PRInlineNote key={note.id} note={note} review={review} />,
        }))}
    />
  );
});

/** The same review controls for a working tree, commit or pull request. */
export function CombinedDiffViewer(props: Props) {
  return <CombinedDiffBody key={props.viewStateKey} {...props} />;
}

function CombinedDiffBody({
  files,
  viewStateKey,
  layout,
  onLayoutChange,
  wrap,
  onWrapChange,
  hideWhitespace: hide,
  onHideWhitespaceChange,
  filesCollapsed,
  colorScheme,
  summary,
  additions,
  deletions,
  renderIcon,
  placeholder,
  review,
  reviewError,
  onRefreshReview,
  guide,
  missing = 0,
}: Props) {
  const {
    collapsed,
    toggle,
    renderViewedCheckbox,
    scroll,
    settings,
    browsing,
    change,
    toggleFiles,
    select,
  } = useCombinedDiffNavigation(files, viewStateKey, review, filesCollapsed);
  const tour = useReviewTour(files, select, guide);
  const [commentTarget, setCommentTarget] = useState<PRLineTarget>();
  const viewedCount = review
    ? files.filter((file) => review.files.get(file.path)).length
    : 0;
  const [localWrap, setDiffWordWrap] = useState(false);
  const diffWordWrap = wrap ?? localWrap;
  const [diffShowWhitespace, setDiffShowWhitespace] = useState(true);
  const hideWhitespace = hide ?? shouldIgnoreTrimWhitespace(diffShowWhitespace);
  const allSectionsCollapsed =
    files.length > 0 && files.every((file) => collapsed(file.path));
  const added = additions ?? files.reduce((sum, file) => sum + file.added, 0);
  const removed =
    deletions ?? files.reduce((sum, file) => sum + file.removed, 0);
  const count = files.length + missing;
  const queueKey = useMemo(
    () => `${viewStateKey ?? ""}\0${files.length}\0${files[0]?.path ?? ""}`,
    [viewStateKey, files],
  );
  const diffQueue = useDiffRenderQueue(queueKey);
  const onFileVisible = useCallback(
    (path: string) => diffQueue.request(path),
    [diffQueue.request],
  );
  useEffect(() => {
    if (settings.selected) diffQueue.request(settings.selected, true);
  }, [settings.selected, diffQueue.request]);

  function action(
    id: string,
    label: string,
    icon: ReactElement,
    priority: number,
    onSelect: () => void,
    pressed?: boolean,
  ): ActionBarItem {
    return {
      id,
      label,
      icon,
      priority,
      onSelect,
      pressed,
      render: () => (
        <IconButton
          label={label}
          variant={pressed ? "secondary" : "quiet"}
          aria-pressed={pressed}
          onClick={onSelect}
        >
          {icon}
        </IconButton>
      ),
    };
  }
  const items = [
    ...(tour.valid && !placeholder
      ? [action("guide", "Guided diff tour", <MapIcon />, 3, tour.open)]
      : []),
    ...(review?.onLoadComments
      ? [
          action(
            "review-comments",
            review.loadingComments
              ? "Loading review comments"
              : "Load inline review comments",
            <MessagesSquare />,
            2,
            review.onLoadComments,
          ),
        ]
      : []),
    ...(review && !reviewError && onRefreshReview && !review.pending
      ? [
          action(
            "refresh-review",
            "Refresh review progress",
            <RefreshCw />,
            0,
            onRefreshReview,
          ),
        ]
      : []),
    ...(files.length > 0
      ? [
          action(
            "fold",
            allSectionsCollapsed ? "Expand all files" : "Collapse all files",
            allSectionsCollapsed ? <UnfoldVertical /> : <FoldVertical />,
            2,
            () =>
              toggle(
                files.map((file) => file.path),
                !allSectionsCollapsed,
              ),
          ),
        ]
      : []),
    action(
      "auto",
      "Auto layout",
      <Scaling />,
      1,
      () => onLayoutChange("auto"),
      layout === "auto",
    ),
    action(
      "unified",
      "Unified diff",
      <AlignJustify />,
      4,
      () => onLayoutChange("unified"),
      layout === "unified",
    ),
    action(
      "split",
      "Split diff",
      <Columns2 />,
      4,
      () => onLayoutChange("split"),
      layout === "split",
    ),
    action(
      "wrap",
      "Wrap lines",
      <WrapText />,
      2,
      () => (onWrapChange ?? setDiffWordWrap)(!diffWordWrap),
      diffWordWrap,
    ),
    action(
      "whitespace",
      "Hide whitespace changes",
      <Pilcrow />,
      1,
      () =>
        onHideWhitespaceChange
          ? onHideWhitespaceChange(!hideWhitespace)
          : setDiffShowWhitespace(hideWhitespace),
      hideWhitespace,
    ),
  ];
  return (
    <div
      data-diff-color-scheme={colorScheme}
      className="@container/review flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <FramedBar
        size="tools"
        start={
          <>
            {files.length > 0 && (
              <IconButton
                label={browsing ? "Hide changed files" : "Browse changed files"}
                aria-pressed={browsing}
                onClick={toggleFiles}
              >
                <PanelLeft />
              </IconButton>
            )}
            {review?.onViewedChange && files.length > 0 && (
              <Progress
                aria-label="Files viewed"
                value={(viewedCount / files.length) * 100}
                className="hidden h-1 w-16 shrink-0 @2xl/review:block"
              />
            )}
            <Text size="meta" tone="muted" full>
              {review?.onViewedChange
                ? `${viewedCount}/${files.length} viewed`
                : (summary ??
                  (count === 1 ? "1 file changed" : `${count} files changed`))}
            </Text>
            {(!missing || files.length > 0) && (
              <>
                <Text
                  size="meta"
                  tone="added"
                  className="hidden shrink-0 tabular-nums @sm/review:inline"
                >
                  +{added}
                </Text>
                <Text
                  size="meta"
                  tone="removed"
                  className="hidden shrink-0 tabular-nums @sm/review:inline"
                >
                  -{removed}
                </Text>
              </>
            )}
            <ActionBar
              label="Diff layout"
              width="content"
              className="ml-auto max-w-[62%]"
              items={items}
            />
          </>
        }
      />
      {tour.dialog}
      {reviewError && (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2 border-b px-3 py-1.5"
        >
          <Text size="meta" tone="muted" className="min-w-0 flex-1 break-words">
            {reviewError}
          </Text>
          <IconButton label="Refresh review progress" onClick={onRefreshReview}>
            <RefreshCw />
          </IconButton>
        </div>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {browsing && (
          <CombinedDiffFiles
            files={files}
            review={review?.onViewedChange ? review.files : undefined}
            selected={settings.selected}
            options={settings}
            onOptions={change}
            renderIcon={renderIcon}
            onSelect={select}
          />
        )}
        <div
          ref={scroll}
          className={`@container/review-patches misty-scrollbar-stable min-h-0 min-w-0 flex-1 overflow-y-auto ${browsing ? "hidden @3xl/review:block" : ""}`}
        >
          {placeholder ?? (
            <>
              {missing > 0 && (
                <EmptyState
                  inline
                  title={
                    missing === 1
                      ? "One change has no text preview"
                      : `${missing} changes have no text preview`
                  }
                />
              )}
              {files.map((file, index) => {
                const open = !collapsed(file.path);
                return (
                  <div key={file.path} data-diff-file="">
                    {index > 0 && <Separator />}
                    <DiffFileHeader
                      path={file.path}
                      previousPath={file.previousPath ?? undefined}
                      leading={renderIcon?.(
                        file.path.split("/").pop() ?? file.path,
                      )}
                      added={file.added}
                      removed={file.removed}
                      open={open}
                      onToggle={() => toggle([file.path], open)}
                      actions={
                        <>
                          {review?.onComment &&
                            review.files.has(file.path) &&
                            !largePatch(file.patch, file.added, file.removed) &&
                            /^@@ /m.test(file.patch) && (
                              <PRLineActions
                                path={file.path}
                                patch={file.patch}
                                disabled={!!review.pending}
                                canKeep={!!review.onKeepPrivate}
                                onTarget={setCommentTarget}
                              />
                            )}
                          {renderViewedCheckbox(file.path)}
                        </>
                      }
                    />
                    {open && (
                      <LazySectionBody
                        ready={diffQueue.isReady(file.path)}
                        onVisible={onFileVisible}
                        root={scroll}
                        file={file}
                        layout={layout}
                        wrap={diffWordWrap}
                        colorScheme={colorScheme}
                        hideWhitespace={hideWhitespace}
                        review={review}
                        onTarget={setCommentTarget}
                      />
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
      {commentTarget && review?.onComment && (
        <PRLineComment
          target={commentTarget}
          provider={review.provider}
          onKeepPrivate={review.onKeepPrivate}
          label={review.label}
          onClose={() => setCommentTarget(undefined)}
          onPost={async (draft) => {
            await review.onComment!(draft);
            toggle([draft.path], false);
          }}
        />
      )}
    </div>
  );
}
