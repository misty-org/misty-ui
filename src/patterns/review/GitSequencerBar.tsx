// Adapted from Orca source-control/panel/operation-row.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";

export interface GitSequencerBarProps {
  operation: "cherryPick" | "revert";
  sha: string;
  canContinue: boolean;
  onContinue: () => void;
  onAbort: () => void;
}

/** The callbacks request review. GitCommitActionDialog confirms the selected operation. */
export function GitSequencerBar({
  operation,
  sha,
  canContinue,
  onContinue,
  onAbort,
}: GitSequencerBarProps) {
  const verb = operation === "revert" ? "Reverting" : "Cherry-picking";
  return (
    <div
      role="group"
      aria-label="Git operation in progress"
      className="flex min-w-0 shrink-0 flex-wrap items-center gap-2 border-b border-charcoal-border px-3 py-2"
    >
      <div className="grid min-w-0 flex-1 basis-40 gap-0.5" role="status">
        <Text size="control" weight="medium" full>
          {verb} {sha.slice(0, 7)}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {canContinue
            ? "Review your staged changes before continuing."
            : "Resolve conflicts and stage the files to continue."}
        </Text>
      </div>
      <div className="flex shrink-0 items-center gap-(--ui-row-gap)">
        <Button
          type="button"
          variant="quiet"
          size="sm"
          onClick={onAbort}
          disabled={!sha.trim()}
        >
          Abort
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onContinue}
          disabled={!canContinue || !sha.trim()}
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
