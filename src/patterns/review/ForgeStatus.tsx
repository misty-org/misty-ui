import {
  CheckCircle2,
  CircleDot,
  GitMerge,
  GitPullRequest,
  GitPullRequestDraft,
  XCircle,
} from "lucide-react";
export function IssueStateIcon({ state }: { state: string }) {
  return state.toLowerCase() === "closed" ? (
    <CheckCircle2
      className="size-4 shrink-0 text-tone-violet"
      aria-hidden="true"
    />
  ) : (
    <CircleDot className="size-4 shrink-0 text-tone-green" aria-hidden="true" />
  );
}

export function PrStateIcon({
  state,
  isDraft,
}: {
  state: string;
  isDraft?: boolean;
}) {
  const normalized = state.toLowerCase();
  if (normalized === "merged") {
    return (
      <GitMerge
        className="size-4 shrink-0 text-tone-violet"
        aria-hidden="true"
      />
    );
  }
  if (normalized === "closed") {
    return (
      <XCircle className="size-4 shrink-0 text-tone-red" aria-hidden="true" />
    );
  }
  if (isDraft) {
    return (
      <GitPullRequestDraft
        className="size-4 shrink-0 text-cream-muted"
        aria-hidden="true"
      />
    );
  }
  return (
    <GitPullRequest
      className="size-4 shrink-0 text-tone-green"
      aria-hidden="true"
    />
  );
}
