// T3 Code ThreadSubagentsPanel.tsx and useSideThreadTrigger.ts at 3230a8a3.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { RefreshCw } from "lucide-react";
import { Button } from "../controls/Button";
import { RowGroupSection } from "../layout/RowGroup";
import { ToolList, ToolRow, ToolRunLabel } from "./ToolTimeline";

export interface WorkflowBranchRow {
  branch: number;
  title: string;
  count: number;
  current: boolean;
  waiting: boolean;
  cancelled: boolean;
}

/** Workflow steps belong to branch threads. A stop always names the current
 * turn, since a submitted step alone cannot establish whether it is active. */
export function WorkflowBranches({
  title,
  members,
  pending,
  onRefresh,
  onOpen,
  onStop,
}: {
  title: string;
  members: WorkflowBranchRow[];
  pending: boolean;
  onRefresh(): void;
  onOpen(branch: number, alternate: boolean): void;
  onStop?: () => void;
}) {
  return (
    <RowGroupSection
      title={title}
      count={members.length}
      action={{
        label: "Refresh workflow",
        icon: RefreshCw,
        disabled: pending,
        onSelect: onRefresh,
      }}
    >
      <ToolList label="Workflow branches">
        {members.map(({ branch, title, count, current, waiting, cancelled }) => {
          const canOpen = !current && !pending;
          const label = [
            current && "Current",
            waiting ? "Needs review" : cancelled ? "Steps cancelled" : undefined,
            count === 1 ? "1 step" : `${count} steps`,
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <li key={branch}>
              <ToolRow
                name={`Branch ${branch}`}
                target={title}
                meta={<ToolRunLabel>{label}</ToolRunLabel>}
                state={waiting ? "waiting" : undefined}
                onToggle={canOpen ? () => onOpen(branch, false) : undefined}
                onAlternateToggle={canOpen ? () => onOpen(branch, true) : undefined}
              />
            </li>
          );
        })}
      </ToolList>
      {onStop ? (
        <Button size="sm" disabled={pending} onClick={onStop}>
          Stop current turn
        </Button>
      ) : null}
    </RowGroupSection>
  );
}
