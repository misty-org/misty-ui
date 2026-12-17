// Captured-turn review and composer excerpts adapted from T3 Code at 3230a8a3.
// MIT © 2026 T3 Tools Inc.
import { FileCode2 } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { Textarea } from "../controls/Textarea";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import {
  DiffFileList,
  DiffView,
  diffFilesFromPatch,
  type DiffDisplay,
  type DiffFile,
  type DiffInput,
  type DiffViewProps,
} from "./DiffView";
import {
  formatTurnReviewComment,
  reviewHunkExcerpt,
} from "./turn_review_excerpt";

export interface TurnReviewFile extends DiffFile {
  changes: readonly DiffInput[];
}

/** Resolve on selection, then repeat the live check on explicit activation.
 * Both stages share a lifetime so a stale selection cannot navigate. */
export type TurnWorkingFileResolver = (
  file: TurnReviewFile,
  current: () => boolean,
) => Promise<(() => Promise<boolean>) | undefined>;

function WorkingFile({
  resolve,
  file,
  onClose,
  hasDraft,
}: {
  resolve: TurnWorkingFileResolver;
  file: TurnReviewFile;
  onClose(): void;
  hasDraft: boolean;
}) {
  const [ready, setReady] = useState<{
    file: TurnReviewFile;
    resolve: TurnWorkingFileResolver;
    current(): boolean;
    open(): Promise<boolean>;
  }>();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const latest = useRef({ hasDraft, onClose });
  useLayoutEffect(() => {
    latest.current = { hasDraft, onClose };
  }, [hasDraft, onClose]);
  useLayoutEffect(() => {
    let active = true;
    const current = () => active;
    void Promise.resolve()
      .then(async () => {
        if (!current()) return;
        setNote("");
        setBusy(false);
        const open = await resolve(file, current);
        if (current() && open) setReady({ file, resolve, current, open });
      })
      .catch(() => {
        // History stays available on old/offline hosts without file access.
      });
    return () => {
      active = false;
    };
  }, [file, resolve]);
  const action =
    ready?.file === file && ready.resolve === resolve && ready.current()
      ? ready
      : undefined;
  async function openWorkingFile() {
    if (!action || busy || !action.current()) return;
    setBusy(true);
    const opened = await action.open().catch(() => false);
    if (!action.current()) return;
    setBusy(false);
    if (!opened) {
      setReady(undefined);
      setNote(
        "Couldn’t verify the working file. Reopen this review to check again.",
      );
    } else if (latest.current.hasDraft) {
      setNote("Opened in Files. Your review comments are still here.");
    } else latest.current.onClose();
  }
  return (
    <>
      {action && (
        <Button
          variant="quiet"
          icon={FileCode2}
          disabled={busy}
          onClick={openWorkingFile}
        >
          Open working file
        </Button>
      )}
      {note && (
        <Text role="status" wrap size="meta" tone="muted">
          {note}
        </Text>
      )}
    </>
  );
}

function CapturedDiff({
  input: source,
  ...props
}: Pick<
  DiffViewProps,
  | "input"
  | "layout"
  | "wrap"
  | "onReviewHunk"
  | "hideWhitespace"
  | "colorScheme"
>) {
  const input = useMemo(() => {
    if (!("patch" in source)) return source;
    // Without a Git header the parser interprets the a/ and b/ prefixes as
    // real directories, changing the file name and reporting a false rename.
    const patch = source.patch.replace(
      /^--- (a\/[^\r\n]+)\r?\n\+\+\+ (b\/[^\r\n]+)$/gm,
      "diff --git $1 $2\n$&",
    );
    return source.patch.startsWith("--- a/") ? { ...source, patch } : source;
  }, [source]);
  // CLI providers may supply a fragment or an entire turn's patch. Never fall
  // through to a different file if a multi-file patch lacks the selected path.
  const fallback = useMemo(() => {
    if (!("patch" in input)) return null;
    try {
      const files = diffFilesFromPatch(input.patch);
      if (files.some((file) => file.path === input.path)) return null;
      if (files.length)
        return (
          <Text wrap size="meta" tone="muted">
            This patch refers to a different file.
          </Text>
        );
    } catch {
      // Show malformed or abbreviated patches as literal text.
    }
    return (
      <pre className="overflow-auto whitespace-pre-wrap break-words text-meta">
        {input.patch}
      </pre>
    );
  }, [input]);
  return <DiffView {...props} input={input} replacement={fallback} />;
}

/** Read the edits captured by a completed turn, independent of the working tree. */
export function TurnReviewDialog({
  files,
  initialPath,
  display,
  onClose,
  onDraft,
  resolveWorkingFile,
}: {
  files: readonly TurnReviewFile[];
  initialPath: string;
  display?: DiffDisplay;
  onClose: () => void;
  onDraft?: (comment: string) => void;
  resolveWorkingFile?: TurnWorkingFileResolver;
}) {
  const [path, setPath] = useState(initialPath);
  const [localLayout, setLayout] = useState<DiffDisplay["layout"]>("unified");
  const [localWrap, setWrap] = useState(false);
  const [localHide, setHide] = useState(false);
  const layout = display?.layout ?? localLayout;
  const wrap = display?.wrap ?? localWrap;
  const hideWhitespace = display?.hideWhitespace ?? localHide;
  const [comments, setComments] = useState<
    Record<string, { text: string; excerpt?: string }>
  >({});
  const hasDraft = Object.values(comments).some(
    (entry) => entry.text || entry.excerpt,
  );
  const comment = Object.hasOwn(comments, path) ? comments[path] : undefined;
  const field = useRef<HTMLTextAreaElement>(null);
  const file = files.find((item) => item.path === path);
  if (!file) return null;
  const setExcerpt = (excerpt?: string) => {
    setComments((current) => ({
      ...current,
      [path]: { text: current[path]?.text ?? "", excerpt },
    }));
    field.current?.focus();
  };
  const drafts = files.flatMap(({ path }) => {
    const saved = Object.hasOwn(comments, path) ? comments[path] : undefined;
    return saved?.text.trim()
      ? [formatTurnReviewComment(path, saved.text, saved.excerpt)]
      : [];
  });
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="media" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Turn changes</DialogTitle>
        </DialogHeader>
        <DialogBody
          data-diff-color-scheme={display?.colorScheme}
          className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
        >
          <div className="max-h-40 min-w-0 overflow-auto md:max-h-none">
            <DiffFileList
              files={files}
              selected={path}
              onSelect={setPath}
              label="Files edited in this turn"
            />
          </div>
          <div key={path} className="min-w-0 space-y-3 overflow-auto">
            <div className="flex flex-wrap items-center gap-2">
              <ChoiceGroup
                label="Diff layout"
                value={layout}
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "unified", label: "Unified" },
                  { value: "split", label: "Split" },
                ]}
                onChange={display?.onLayoutChange ?? setLayout}
              />
              <Button
                aria-pressed={wrap}
                variant={wrap ? "secondary" : "quiet"}
                onClick={() => (display?.onWrapChange ?? setWrap)(!wrap)}
              >
                Wrap lines
              </Button>
              <Button
                aria-pressed={hideWhitespace}
                variant={hideWhitespace ? "secondary" : "quiet"}
                onClick={() =>
                  (display?.onHideWhitespaceChange ?? setHide)(!hideWhitespace)
                }
              >
                Hide whitespace changes
              </Button>
              {resolveWorkingFile && (
                <WorkingFile
                  resolve={resolveWorkingFile}
                  file={file}
                  hasDraft={hasDraft}
                  onClose={onClose}
                />
              )}
            </div>
            {!file.changes.length && (
              <Text wrap size="control" tone="muted">
                This turn recorded a path without a patch.
              </Text>
            )}
            {file.changes.map((input, index) => (
              <CapturedDiff
                key={index}
                input={input}
                layout={layout}
                wrap={wrap}
                hideWhitespace={hideWhitespace}
                colorScheme={display?.colorScheme}
                onReviewHunk={
                  onDraft
                    ? (diff, hunk) => setExcerpt(reviewHunkExcerpt(diff, hunk))
                    : undefined
                }
              />
            ))}
          </div>
        </DialogBody>
        {onDraft && (
          <div className="grid min-w-0 gap-2">
            {comment?.excerpt && (
              <div className="flex min-w-0 items-center gap-2">
                <Text
                  size="meta"
                  tone="muted"
                  className="min-w-0 flex-1 truncate"
                >
                  {path} {comment.excerpt.split("\n", 1)[0]}
                </Text>
                <Button variant="quiet" onClick={() => setExcerpt()}>
                  Remove excerpt
                </Button>
              </div>
            )}
            <Textarea
              ref={field}
              aria-label="Review comment"
              placeholder={`Comment on ${path}`}
              rows={2}
              value={comment?.text ?? ""}
              onChange={(event) => {
                const text = event.target.value;
                setComments((current) => ({
                  ...current,
                  [path]: { ...current[path], text },
                }));
              }}
            />
          </div>
        )}
        <DialogFooter>
          <Button variant="quiet" onClick={onClose}>
            Close
          </Button>
          {onDraft && (
            <Button
              variant="primary"
              disabled={!drafts.length}
              onClick={() => {
                onDraft(drafts.join("\n\n"));
                onClose();
              }}
            >
              {drafts.length > 1
                ? `Add ${drafts.length} comments to prompt`
                : "Add to prompt"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
