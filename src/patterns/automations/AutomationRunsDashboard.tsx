// Adapted from Orca's automations/runs/AutomationRunsDashboard,
// AutomationRunDetailsPage and AutomationRunRerunButton.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState, type ComponentProps } from "react";
import { ArrowUpRight, Pencil, RefreshCw } from "lucide-react";
import type { AutomationRunInspection } from "./automation_run_content";
import { AutomationRunOutput } from "./AutomationRunOutput";
import { Button } from "../../controls/Button";
import { FieldError } from "../../controls/Field";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { WorkbenchItems } from "../../navigation/workbench/WorkbenchItems";
import { AutomationScheduleDetails } from "./AutomationScheduleDetails";
import {
  countAutomationRunOutcomes,
  type AutomationRunOutcome,
} from "./automation_runs_dashboard";

export type { AutomationRunInspection } from "./automation_run_content";

export type AutomationRunEntry = {
  id: string;
  name: string;
  agent: string;
  computer: string;
  at: number;
  automatic: boolean;
  result: string;
  explanation: string;
  outcome: AutomationRunOutcome;
  current: ComponentProps<typeof AutomationScheduleDetails>;
  onOpen?: () => void;
  inspection?: AutomationRunInspection;
  onEdit: () => void;
  onToggle?: () => void;
  onRerun?: () => void;
  /** End tracking for this attempt only. The underlying agent can keep working. */
  onStopTracking?: () => void;
};

const outcomes: Record<AutomationRunOutcome, string> = {
  reply: "Agent replied",
  active: "In progress",
  failed: "Failed",
  stopped: "Stopped or removed",
  unavailable: "Unavailable",
};

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="lg"
      className="flex min-w-0 flex-col gap-1 px-3 py-2"
    >
      <Text size="meta" tone="muted" wrap>
        {label}
      </Text>
      <Text size="page" weight="medium" className="tabular-nums">
        {value}
      </Text>
    </Surface>
  );
}

function RunDetail({ row, busy }: { row: AutomationRunEntry; busy: boolean }) {
  const [review, setReview] = useState(false);
  return (
    <Surface
      tone="card"
      radius="xl"
      className="mb-2 flex min-w-0 flex-col gap-2 p-3"
    >
      <Text size="control" weight="medium" wrap>
        {row.name}
      </Text>
      <Text size="meta" tone="muted" wrap>
        {row.automatic ? "Scheduled" : "Manual"} run on{" "}
        {new Date(row.at).toLocaleString()}
      </Text>
      <Text
        size="control"
        tone={row.outcome === "failed" ? "danger" : "default"}
        wrap
      >
        {row.explanation}
      </Text>
      {!busy && row.inspection && (
        <AutomationRunOutput key={row.inspection.key} source={row.inspection} />
      )}
      <div className="flex min-w-0 flex-wrap gap-2">
        {row.onOpen && (
          <Button icon={ArrowUpRight} disabled={busy} onClick={row.onOpen}>
            Open thread
          </Button>
        )}
        <Button icon={Pencil} disabled={busy} onClick={row.onEdit}>
          Edit schedule
        </Button>
        <Button disabled={busy || !row.onToggle} onClick={row.onToggle}>
          {row.current.enabled ? "Pause" : "Resume"}
        </Button>
        {row.onStopTracking && (
          <Button disabled={busy} onClick={row.onStopTracking}>
            Stop tracking
          </Button>
        )}
        {!review && (
          <Button
            icon={RefreshCw}
            disabled={busy || !row.onRerun}
            onClick={() => setReview(true)}
          >
            Rerun
          </Button>
        )}
      </div>
      {!row.onRerun && (
        <Text size="meta" tone="muted" wrap>
          Rerun requires a writable private agent channel and an available
          computer.
        </Text>
      )}
      {review && row.onRerun && (
        <>
          <Text size="control" weight="medium" wrap>
            Review current schedule
          </Text>
          <Text size="meta" wrap>
            A new private thread will use the current prompt and computer.
            Earlier settings may differ. Running once leaves the schedule{" "}
            {row.current.enabled ? "enabled" : "paused"}.
          </Text>
          <Text size="control" weight="medium" wrap>
            {row.agent}, {row.computer}
          </Text>
          <AutomationScheduleDetails {...row.current} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                setReview(false);
                row.onRerun?.();
              }}
            >
              Run now
            </Button>
            <Button disabled={busy} onClick={() => setReview(false)}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Surface>
  );
}

export function AutomationRunsDashboard({
  entries,
  failures,
  onLoadMore,
  loadingMore,
  busy,
  now,
}: {
  entries: readonly AutomationRunEntry[];
  failures: readonly string[];
  onLoadMore?: () => void;
  loadingMore?: boolean;
  busy: boolean;
  now: number;
}) {
  const counts = countAutomationRunOutcomes(entries, now);
  const completeFailure = failures.length > 0 && entries.length === 0;
  return (
    <div className="@container/runs flex min-w-0 flex-col gap-2">
      {failures.length > 0 && (
        <FieldError
          message={
            "Couldn’t load run history for " +
            failures.join(", ") +
            ". Refresh to retry."
          }
        />
      )}
      {!completeFailure && entries.length > 0 && (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-2 @xl/runs:grid-cols-4">
            <SummaryCard label="Replies in 24h" value={counts.replies24h} />
            <SummaryCard label="Failures in 24h" value={counts.failed24h} />
            <SummaryCard label="Replies in 7 days" value={counts.replies7d} />
            <SummaryCard label="Failures in 7 days" value={counts.failed7d} />
          </div>
          <Text size="meta" tone="muted" wrap>
            Totals cover {entries.length} loaded{" "}
            {entries.length === 1 ? "attempt" : "attempts"}. Agent and computer
            show current settings.
          </Text>
        </>
      )}
      <WorkbenchItems
        label="runs"
        dateHeading="Run time"
        empty={
          completeFailure
            ? "No run history available."
            : "No runs recorded yet."
        }
        rows={entries.map((row) => {
          const trigger = row.automatic ? "Scheduled" : "Manual";
          return {
            id: row.id,
            name: row.name,
            subtitle: [trigger, row.agent, row.computer].join(", "),
            status: row.result,
            timestamp: row.at,
            dateLabel: new Date(row.at).toLocaleString(),
            facets: {
              Outcome: outcomes[row.outcome],
              Trigger: trigger,
              Computer: row.computer,
              Agent: row.agent,
              Schedule: row.current.enabled ? "Enabled" : "Paused",
            },
            details: () => <RunDetail key={row.id} row={row} busy={busy} />,
          };
        })}
      />
      {onLoadMore && (
        <Button
          className="self-center"
          variant="quiet"
          onClick={onLoadMore}
          disabled={busy || loadingMore}
          aria-busy={loadingMore}
        >
          Load older runs
        </Button>
      )}
    </div>
  );
}
