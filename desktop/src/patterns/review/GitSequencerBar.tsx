import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";

export interface GitSequencerBarProps {
  operation: "cherryPick" | "revert" | "merge" | "rebase";
  /** The commit being applied, when there is one. */
  sha?: string;
  canContinue: boolean;
  /** Why it paused, in place of the usual line. */
  reason?: string;
  onContinue: () => void;
  /** Only a rebase can leave the current commit out. */
  onSkip?: () => void;
  onAbort: () => void;
}

const verbs = {
  cherryPick: "Cherry-picking",
  revert: "Reverting",
  merge: "Merging",
  rebase: "Rebasing",
};

/** The callbacks request review. GitCommitActionDialog confirms the selected operation. */
export function GitSequencerBar({
  operation,
  sha,
  canContinue,
  reason,
  onContinue,
  onSkip,
  onAbort,
}: GitSequencerBarProps) {
  const unknown = sha !== undefined && !sha.trim();
  return (
    <div
      role="group"
      aria-label="Git operation in progress"
      className="flex min-w-0 shrink-0 flex-wrap items-center gap-2 border-b border-charcoal-border px-3 py-2"
    >
      <div className="grid min-w-0 flex-1 basis-40 gap-0.5" role="status">
        <Text size="control" weight="medium" full>
          {[verbs[operation], sha?.slice(0, 7)].filter(Boolean).join(" ")}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {reason ??
            (canContinue
              ? "Review your staged changes before continuing."
              : "Resolve conflicts and stage the files to continue.")}
        </Text>
      </div>
      <div className="flex shrink-0 items-center gap-(--ui-row-gap)">
        <Button
          type="button"
          variant="quiet"
          size="sm"
          onClick={onAbort}
          disabled={unknown}
        >
          Abort
        </Button>
        {onSkip && (
          <Button type="button" variant="quiet" size="sm" onClick={onSkip}>
            Skip commit
          </Button>
        )}
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onContinue}
          disabled={!canContinue || unknown}
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
