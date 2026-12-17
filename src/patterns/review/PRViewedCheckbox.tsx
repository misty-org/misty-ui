// Adapted from Orca's github/PRViewedCheckbox.tsx and pull-request-page/files/viewed-toggle.tsx.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Check, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { Tooltip } from "../../overlays/Tooltip";
import type { PRLineDraft } from "./PRLineComment";

export interface PRFileReview {
  label: string;
  provider?: "GitHub" | "GitLab";
  comments: readonly PRLineNote[];
  onKeepPrivate?(draft: PRLineDraft): Promise<void>;
  onComment?(draft: PRLineDraft): Promise<void>;
  onLoadComments?(): void;
  onOpenThread?(note: PRLineNote): void;
  loadingComments?: boolean;
  files: ReadonlyMap<string, boolean>;
  pending?: string;
  onViewedChange?(path: string, viewed: boolean): Promise<boolean>;
}

export interface PRLineNote extends PRLineDraft {
  id: string;
  author: string;
  resolved?: boolean;
  threadId?: string;
  /** null denotes page one. Absence means this is not a thread root. */
  threadCursor?: string | null;
}

function PRViewedCheckbox({
  checked,
  pending,
  busy,
  filePath,
  onToggle,
}: {
  checked: boolean;
  pending: boolean;
  busy: boolean;
  filePath: string;
  onToggle(): void;
}) {
  // Leave the checkbox focusable during the write. The header stays mounted
  // through fold changes, so a keyboard user can keep their place.
  return (
    <Tooltip content={checked ? "Unmark viewed" : "Mark viewed"} side="bottom">
      <Pressable
        role="checkbox"
        wash="control"
        data-viewed-path={filePath}
        aria-checked={checked}
        aria-busy={pending}
        aria-disabled={busy}
        aria-label={
          checked
            ? `Unmark ${filePath} as viewed`
            : `Mark ${filePath} as viewed`
        }
        onClick={(event) => {
          event.stopPropagation();
          if (!busy) onToggle();
        }}
        className={cn(
          "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-meta text-cream-muted",
          checked && "text-cream",
          busy && "cursor-default",
        )}
      >
        <span
          className={cn(
            "flex size-4 items-center justify-center rounded-sm border border-charcoal-border-strong",
            checked && !pending && "border-cream bg-cream text-charcoal-bg",
          )}
        >
          {pending ? (
            <LoaderCircle className="size-3 animate-spin" />
          ) : checked ? (
            <Check className="size-3" strokeWidth={3} />
          ) : null}
        </span>
        <span className="hidden @md/review-patches:inline">Viewed</span>
      </Pressable>
    </Tooltip>
  );
}

// An initial viewed entry starts collapsed. A manual toggle, even while
// GitHub is replying, always wins over the automatic fold.
export function usePRViewedFold(
  review?: PRFileReview,
  filesCollapsed = false,
  initial?: ReadonlyMap<string, boolean>,
) {
  const [overrides, setOverrides] = useState(
    () => new Map<string, boolean>(initial),
  );
  const manual = useRef(new Map(initial));
  const revisions = useRef(new Map<string, number>());
  const collapsed = (path: string) =>
    overrides.get(path) ?? (filesCollapsed || review?.files.get(path) === true);
  function toggle(paths: readonly string[], fold: boolean, remember = true) {
    for (const path of paths) {
      if (remember) manual.current.set(path, fold);
      else manual.current.delete(path);
      revisions.current.set(path, (revisions.current.get(path) ?? 0) + 1);
    }
    setOverrides((prev) => {
      const next = new Map(prev);
      for (const path of paths) next.set(path, fold);
      return next;
    });
  }
  function renderViewedCheckbox(path: string) {
    const viewed = review?.files.get(path);
    const onViewedChange = review?.onViewedChange;
    if (!review || !onViewedChange || viewed === undefined) return;
    return (
      <PRViewedCheckbox
        checked={viewed}
        filePath={path}
        pending={review.pending === path}
        busy={review.pending !== undefined}
        onToggle={() => {
          const revision = revisions.current.get(path);
          void onViewedChange(path, !viewed).then((landed) => {
            if (landed && revisions.current.get(path) === revision)
              toggle([path], !viewed, false);
          });
        }}
      />
    );
  }
  return { collapsed, toggle, renderViewedCheckbox, overrides: manual };
}
