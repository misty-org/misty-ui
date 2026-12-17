// Adapted from T3 Code WorkflowInbox (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useRef, useState, type KeyboardEvent } from "react";
import { WorkflowTimeLimit } from "./WorkflowTimeLimit";
import { WorkflowOutput, type WorkflowOutputSource } from "./WorkflowOutput";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Button } from "../../controls/Button";
import { SearchField } from "../../controls/SearchField";
import { OptionSelect } from "../../controls/OptionSelect";
import { FieldError } from "../../controls/Field";
import { Text } from "../../display/Text";
import { NavRow, NavRowLabel } from "../../navigation/NavRow";
import { RowGroupSection } from "../../layout/RowGroup";
import {
  workflowBranchFeed,
  workflowInboxNext,
  workflowInboxQueue,
  workflowInboxStep,
  type WorkflowInboxRow,
  type WorkflowInboxSort,
} from "./workflow_inbox";

export interface WorkflowInboxRun {
  id: string;
  name: string;
  workflow: string;
  destination: string;
  startedAt: string;
  status: string;
  steps: readonly {
    id: string;
    name: string;
    message: string;
    status: string;
    error?: string;
    branch?: number;
    timeout_ms?: number;
  }[];
  approval?: { id: string; title: string; count: number; canApprove: boolean };
  readOutput?: WorkflowOutputSource;
  openThread?: () => void;
  openBranch?: (branch: number) => void;
  decide?: (approve: boolean) => Promise<boolean>;
}

function statusText(value: string) {
  switch (value) {
    case "waiting_approval":
      return "Needs review";
    case "queued":
      return "Queued";
    case "pending":
      return "Pending";
    case "cancelled":
      return "Cancelled";
    default:
      return value;
  }
}

function asRow(run: WorkflowInboxRun): WorkflowInboxRow {
  const when = Date.parse(run.startedAt);
  return {
    key: JSON.stringify([run.id, run.approval?.id ?? ""]),
    runId: run.id,
    title: run.name,
    workflow: run.workflow,
    askedAt: Number.isFinite(when) ? new Date(when).toISOString() : "",
    destination: run.destination,
    kind: run.status,
    pending: run.approval?.title,
    stepNames: run.steps.map((item) => item.name),
  };
}

function Detail({
  run,
  busy,
  decide,
}: {
  run: WorkflowInboxRun;
  busy: boolean;
  decide: (approved: boolean) => void;
}) {
  const pending = run.approval;
  const reviewing = run.steps.find((step) => step.id === pending?.id)?.branch;
  const branches = workflowBranchFeed(run.steps);
  return (
    <div className="flex min-w-0 flex-col gap-3 p-3">
      <div className="grid min-w-0 gap-1">
        <Text weight="medium" wrap>
          {run.name}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {run.destination}, {new Date(run.startedAt).toLocaleString()}
        </Text>
      </div>
      <div className="@container/branches">
        <div
          className={
            branches.length > 1
              ? "grid items-start gap-3 @lg/branches:grid-cols-2"
              : "grid gap-3"
          }
        >
          {branches.map(({ branch, steps, first }) => (
            <div key={branch ?? 0} className="grid min-w-0 gap-3">
              {branch && (
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <Text size="control" weight="medium" wrap>
                    Branch {branch}
                  </Text>
                  {run.openBranch && (
                    <Button
                      variant="quiet"
                      disabled={busy}
                      onClick={() => run.openBranch?.(branch)}
                    >
                      Open thread {branch}
                    </Button>
                  )}
                </div>
              )}
              {steps.map((step, index) => (
                <div className="grid min-w-0 gap-1" key={step.id || index}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Text size="control" wrap weight="medium">
                      {first + index + 1}. {step.name}
                    </Text>
                    <Text
                      size="meta"
                      tone={
                        step.status === "waiting_approval" ? "waiting" : "muted"
                      }
                    >
                      {branch &&
                      step.status === "waiting_approval" &&
                      step.id !== pending?.id
                        ? "Review later"
                        : statusText(step.status)}
                    </Text>
                  </div>
                  {step.message && (
                    <Text
                      size="meta"
                      className="whitespace-pre-wrap break-words"
                      wrap
                    >
                      {step.message}
                    </Text>
                  )}
                  <WorkflowTimeLimit milliseconds={step.timeout_ms} />
                  {step.error && <FieldError message={step.error} />}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      {pending ? (
        pending.count ? (
          <Text size="meta" wrap>
            Approval queues{" "}
            {pending.count === 1
              ? pending.title
              : pending.count + " steps starting with " + pending.title}
            {reviewing
              ? " in branch " +
                reviewing +
                ". Declining cancels every unqueued prompt across all branches. Queued prompts can still run."
              : ", even if the previous step is running. Review the thread first."}
          </Text>
        ) : (
          <FieldError message="The review step changed. Refresh before you respond." />
        )
      ) : (
        <Text size="meta" wrap>
          {run.status === "queued"
            ? branches.length > 1
              ? run.readOutput
                ? "Check for the final reply from each branch in order."
                : "Prompts queued. Open each thread for results."
              : run.readOutput
                ? "Check for the final reply when the steps finish."
                : "Prompts queued. Check the thread for results."
            : statusText(run.status)}
        </Text>
      )}
      {run.readOutput &&
        (pending
          ? pending.count > 0 &&
            run.readOutput.prior?.approval === pending.id &&
            run.readOutput.prior.branch === reviewing
          : !run.readOutput.prior) && (
          <WorkflowOutput key={run.readOutput.key} source={run.readOutput} />
        )}
      {!!pending?.count && !pending.canApprove && (
        <Text size="meta" wrap>
          Check channel access and the selected computer before approving.
        </Text>
      )}
      <div className="flex flex-wrap gap-2">
        {run.openThread && !run.openBranch && (
          <Button disabled={busy} onClick={run.openThread}>
            Open thread
          </Button>
        )}
        {!!pending?.count && run.decide && (
          <>
            <Button
              disabled={busy || !pending.canApprove}
              variant="primary"
              onClick={() => decide(true)}
            >
              {pending.count > 1
                ? "Approve " + pending.count + " steps"
                : "Approve step"}
            </Button>
            <Button disabled={busy} onClick={() => decide(false)}>
              Decline
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** Keep an answered row where it was during this session, but only while
 * its run remains visible to this reader. Reuse live details and actions. */
export function WorkflowInbox({
  runs,
  busy,
  loadOlder,
}: {
  runs: readonly WorkflowInboxRun[];
  busy: boolean;
  loadOlder?: () => void;
}) {
  const [scope, setScope] = useState<"all" | "needs">("all");
  const [text, setText] = useState("");
  const [sort, setSort] = useState<WorkflowInboxSort>("newest");
  const [selection, setSelection] = useState<string | null>(null);
  const [answered, setAnswered] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const locked = useRef(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const rows = runs.map(asRow);
  const byId = new Map(runs.map((r) => [r.id, r]));
  const open = rows.filter((row) => byId.get(row.runId)?.approval);
  const closed = rows.filter(
    (row) => !byId.get(row.runId)?.approval && answered.includes(row.runId),
  );
  const queue = workflowInboxQueue(
    scope === "all" ? rows : open,
    scope === "all" ? [] : closed,
    { sort, text, kind: null },
  );
  // Pin the inspected run across polling, sorting, and new approvals. Never
  // hold a copy of a prompt or action after the run loses read access.
  const active = queue.find((row) => row.runId === selection) ?? queue[0];
  if (active && active.runId !== selection) setSelection(active.runId);
  const run = active && byId.get(active.runId);
  const stops = (key: string) =>
    scope === "all" || open.some((row) => row.key === key);
  const pick = (key: string | null, focus = false) => {
    setSelection(queue.find((row) => row.key === key)?.runId ?? null);
    if (key && focus) buttons.current.get(key)?.focus();
  };
  const navigate = (event: KeyboardEvent, from: string | null) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    if (["ArrowDown", "j", "ArrowUp", "k"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      pick(
        workflowInboxStep(
          queue,
          from,
          event.key === "ArrowDown" || event.key === "j" ? 1 : -1,
          stops,
        ),
        true,
      );
    } else if (event.key === "l" && !busy && !sending) {
      const focused = queue.find((row) => row.key === from);
      const openThread = focused && byId.get(focused.runId)?.openThread;
      if (!openThread) return;
      event.preventDefault();
      event.stopPropagation();
      openThread();
    }
  };
  async function decide(approved: boolean) {
    if (!active || !run?.decide || busy || locked.current) return;
    locked.current = true;
    setSending(true);
    try {
      if (!(await run.decide(approved))) return;
      setAnswered((before) => [
        ...before.filter((id) => id !== run.id),
        run.id,
      ]);
      const next =
        scope === "needs"
          ? workflowInboxNext(
              queue,
              active.key,
              (key) => key !== active.key && stops(key),
            )
          : null;
      setSelection(queue.find((row) => row.key === next)?.runId ?? run.id);
    } finally {
      locked.current = false;
      setSending(false);
    }
  }
  return (
    <RowGroupSection title="Your workflows">
      {rows.length === 0 ? (
        <Text size="meta" wrap tone="muted">
          Your workflow history will appear here.
        </Text>
      ) : (
        <>
          <div className="mb-2 flex min-w-0 flex-wrap items-center gap-2">
            <ChoiceGroup
              label="Workflow history"
              value={scope}
              onChange={(next) => {
                setScope(next);
                if (next === "needs" && !run?.approval) setSelection(null);
              }}
              options={[
                { value: "all", label: "All runs" },
                { value: "needs", label: "Needs you (" + open.length + ")" },
              ]}
            />
            <SearchField
              containerClassName="min-w-0 grow basis-40"
              findScope="page"
              aria-label="Search workflow runs"
              placeholder="Search workflow runs"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (
                  (e.key === "Enter" || e.key === "ArrowDown") &&
                  active &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  pick(active.key, true);
                }
              }}
            />
            <OptionSelect
              aria-label="Sort workflow runs"
              value={sort}
              onValueChange={(v) =>
                setSort(v === "oldest" ? "oldest" : "newest")
              }
              options={[
                { value: "newest", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
              ]}
            />
          </div>
          {active && run ? (
            <div className="@container/workflow-inbox border-y border-charcoal-border">
              <div className="grid min-w-0 @2xl/workflow-inbox:grid-cols-[minmax(13rem,1fr)_2fr]">
                <div className="flex max-h-64 min-w-0 flex-col gap-0.5 overflow-y-auto border-b border-charcoal-border py-2 @2xl/workflow-inbox:max-h-[60vh] @2xl/workflow-inbox:border-r @2xl/workflow-inbox:border-b-0 @2xl/workflow-inbox:pr-2">
                  {queue.map((row) => (
                    <NavRow
                      key={row.key}
                      tone="page"
                      selected={active.key === row.key}
                      aria-pressed={active.key === row.key}
                      ref={(node) => {
                        if (node) buttons.current.set(row.key, node);
                        else buttons.current.delete(row.key);
                      }}
                      tall
                      onClick={() => pick(row.key)}
                      onKeyDown={(e) => navigate(e, row.key)}
                    >
                      <span className="flex min-w-0 flex-1 flex-col items-start">
                        <NavRowLabel>{row.title}</NavRowLabel>
                        <Text
                          size="meta"
                          tone={row.pending ? "waiting" : "muted"}
                          className="max-w-full"
                        >
                          {row.pending || statusText(row.kind)}
                        </Text>
                      </span>
                      <Text size="micro" tone="muted">
                        {row.askedAt
                          ? new Date(row.askedAt).toLocaleDateString()
                          : null}
                      </Text>
                    </NavRow>
                  ))}
                </div>
                <Detail
                  key={active.key}
                  run={run}
                  busy={busy || sending}
                  decide={(value) => void decide(value)}
                />
              </div>
            </div>
          ) : (
            <Text size="meta" tone="muted" wrap>
              {loadOlder
                ? "No matches in the loaded runs."
                : text
                  ? "No matching workflows."
                  : "No approvals waiting."}
            </Text>
          )}
        </>
      )}
      {loadOlder && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 pt-2">
          <Button
            variant="secondary"
            disabled={busy || sending}
            onClick={loadOlder}
          >
            Load older runs
          </Button>
          <Text size="meta" tone="muted" wrap>
            Search and approval counts cover the loaded runs.
          </Text>
        </div>
      )}
    </RowGroupSection>
  );
}
