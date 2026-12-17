// Adapted from Orca shared/orchestration/dock/worker-dock and
// native-chat/tools/tasks/dock/use-worker-dock-owner-actions at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
import { useRef, useState } from "react";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { Disclosure } from "../layout/Disclosure";
import { RowGroupSection } from "../layout/RowGroup";

interface Settlement {
  run: string;
  dispatchId: string;
  settlement: string;
}
export interface WorkerDockReview {
  settlements: Settlement[];
  acknowledged: boolean;
}
export type AcknowledgeWorkers = (request: WorkerDockReview) => Promise<void>;
export interface WorkerDockResult extends Settlement {
  state: "failed" | "stopped" | "unexpected" | "succeeded";
  title: string;
  createdAt: string;
  engine?: string;
  model?: string;
  worktree?: "new-child" | "new-top-level";
  message?: string;
  reason?: string;
  partial?: boolean;
  acknowledged: boolean;
}
type Row = WorkerDockResult & {
  objective: string;
  ownerActionsAvailable: boolean;
};

const status = {
  failed: "Failed",
  unexpected: "Abandoned",
  stopped: "Stopped",
  succeeded: "Completed",
};
function clearable(row: Row) {
  return (
    (row.state === "failed" || row.state === "unexpected") &&
    !!row.settlement &&
    row.ownerActionsAvailable
  );
}
function compare(a: Row, b: Row) {
  const at = Date.parse(a.createdAt);
  const bt = Date.parse(b.createdAt);
  return (
    (Number.isFinite(bt) ? bt : 0) - (Number.isFinite(at) ? at : 0) ||
    a.dispatchId.localeCompare(b.dispatchId)
  );
}
function Result({
  row,
  busy,
  review,
}: {
  row: Row;
  busy: boolean;
  review: (rows: Row[], acknowledged: boolean) => void;
}) {
  const task = row.title || "Worker";
  const details = [
    row.engine,
    row.model,
    row.worktree === "new-child"
      ? "Child worktree"
      : row.worktree === "new-top-level"
        ? "Independent worktree"
        : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Disclosure
      kind="row"
      title={
        <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 text-left">
          <Text size="control" weight="medium" wrap>
            {task}
          </Text>
          <Text
            tone={
              row.acknowledged
                ? "muted"
                : row.state === "failed"
                  ? "danger"
                  : row.state === "unexpected"
                    ? "waiting"
                    : "muted"
            }
            size="caption"
          >
            {row.acknowledged ? "Cleared · " : ""}
            {status[row.state]}
          </Text>
        </span>
      }
    >
      <div className="grid min-w-0 gap-2 px-2">
        <Text size="meta" wrap tone="muted">
          {row.objective}
        </Text>
        {details && (
          <Text size="caption" tone="muted" wrap>
            {details}
          </Text>
        )}
        {row.reason && (
          <Text size="meta" wrap className="select-text whitespace-pre-wrap">
            {row.reason}
          </Text>
        )}
        {row.message && (
          <Text size="meta" wrap className="select-text whitespace-pre-wrap">
            {row.message}
          </Text>
        )}
        {row.partial && (
          <Text size="meta" tone="muted" wrap>
            Some worker output was omitted.
          </Text>
        )}
        {clearable(row) && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() => review([row], !row.acknowledged)}
            >
              {row.acknowledged ? "Undo clear" : "Clear failure"}
            </Button>
            <Text size="caption" tone="muted" wrap>
              Run history stays available.
            </Text>
          </div>
        )}
      </div>
    </Disclosure>
  );
}

export function WorkerDock({
  rows,
  onAcknowledge,
}: {
  rows: Row[];
  onAcknowledge?: AcknowledgeWorkers;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const [limit, setLimit] = useState(10);
  const attention = rows
    .filter((row) => !row.acknowledged && clearable(row))
    .sort(compare);
  const history = rows
    .filter((row) => row.acknowledged || !clearable(row))
    .sort(compare);
  if (!rows.length) return null;
  const review = async (captured: Row[], acknowledged: boolean) => {
    if (!onAcknowledge || pending.current || !captured.length) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    // Capture these exact settlement IDs before awaiting. New results arriving
    // during the write must not disappear when the next poll returns.
    const settlements = captured
      .filter(clearable)
      .map(({ run, dispatchId, settlement }) => ({
        run,
        dispatchId,
        settlement,
      }));
    try {
      for (let offset = 0; offset < settlements.length; offset += 1000)
        await onAcknowledge({
          settlements: settlements.slice(offset, offset + 1000),
          acknowledged,
        });
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const result = (row: Row) => (
    <Result
      key={row.settlement}
      row={row}
      busy={busy}
      review={(rows, value) => void review(rows, value)}
    />
  );
  return (
    <RowGroupSection
      title="Worker results"
      count={rows.length}
      action={
        onAcknowledge && attention.length > 1
          ? {
              label: "Clear all",
              disabled: busy,
              onSelect: () => void review(attention, true),
            }
          : undefined
      }
    >
      {failed && (
        <Text role="alert" tone="danger" size="meta" wrap>
          Couldn’t update the worker list. Check the latest results and try
          again.
        </Text>
      )}
      {attention.map(result)}
      {!!history.length && (
        <Disclosure kind="row" title={"History · " + history.length}>
          {history.slice(0, limit).map(result)}
          {history.length > limit && (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => setLimit((n) => n + 20)}
            >
              Show more
            </Button>
          )}
        </Disclosure>
      )}
    </RowGroupSection>
  );
}
