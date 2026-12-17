// Adapted from T3 Code buildWorkflowFeed in packages/client-runtime/src/workflows.ts.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { Text } from "../../display/Text";

export interface WorkflowStepTiming {
  branch: number;
  name: string;
  startMs: number;
  durationMs: number;
}

// Use the verified turn intervals, never the queue times. As in the T3 feed,
// a later step can extend the overlapping group beyond its first member.
export function workflowTimingGroups(steps: readonly WorkflowStepTiming[]) {
  const rows: WorkflowStepTiming[][] = [];
  let until = 0;
  for (const step of [...steps].sort((a, b) => a.startMs - b.startMs)) {
    const last = rows.at(-1);
    if (last && step.startMs < until) {
      last.push(step);
      until = Math.max(until, step.startMs + step.durationMs);
    } else {
      rows.push([step]);
      until = step.startMs + step.durationMs;
    }
  }
  return rows;
}

function duration(ms: number) {
  if (ms < 1000) return ms + " ms";
  if (ms < 60_000) return (ms / 1000).toFixed(1) + " s";
  return (
    Math.floor(ms / 60_000) + " min " + Math.floor((ms % 60_000) / 1000) + " s"
  );
}

export function WorkflowTiming({
  steps,
}: {
  steps: readonly WorkflowStepTiming[];
}) {
  const rows = workflowTimingGroups(steps);
  const first = rows[0]?.[0];
  if (!first) return null;
  const end = Math.max(...steps.map((step) => step.startMs + step.durationMs));
  return (
    <section
      className="@container/timing grid min-w-0 gap-2"
      aria-label="Step timing"
    >
      <Text size="meta" tone="muted">
        Elapsed {duration(end - first.startMs)}
      </Text>
      {rows.map((row, index) => (
        <div key={index} className="grid min-w-0 gap-1">
          {row.length > 1 && (
            <Text size="meta" weight="medium">
              Overlapping steps
            </Text>
          )}
          <div
            className={
              row.length > 1 ? "grid gap-2 @lg/timing:grid-cols-2" : "grid"
            }
          >
            {row.map((step, i) => (
              <div key={i} className="grid min-w-0 gap-1">
                <Text size="control" wrap>
                  {step.name}
                </Text>
                <Text size="meta" tone="muted" wrap>
                  Branch {step.branch} · +
                  {duration(step.startMs - first.startMs)} ·{" "}
                  {duration(step.durationMs)}
                </Text>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
