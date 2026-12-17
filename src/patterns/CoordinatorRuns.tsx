import {
  WorkerDock,
  type AcknowledgeWorkers,
  type WorkerDockResult,
} from "./WorkerDock";
export type { WorkerDockReview, WorkerDockResult } from "./WorkerDock";
import { FolderOpen } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "../controls/Button";
import { Input } from "../controls/Input";
import { Field, FieldError } from "../controls/Field";
import { Text } from "../display/Text";
import { RowGroupSection } from "../layout/RowGroup";
import { TurnFold, TurnTasks, type TurnTaskState } from "./ToolTimeline";

interface Decision {
  id: string;
  task: string;
  question: string;
  options: string[];
  status: "resolved" | "pending";
  resolution?: string;
}
interface Assignment {
  id: string;
  displayName: string;
  parent?: string;
  deps: string[];
  status:
    "pending" | "ready" | "dispatched" | "failed" | "completed" | "blocked";
}
export interface CoordinatorRun {
  id: string;
  historical?: boolean;
  objective: string;
  tasks: Assignment[];
  gates: Decision[];
  results?: WorkerDockResult[];
  retained?: {
    id: string;
    title: string;
    state: string;
    result?: string;
    earlier?: string[];
    partial?: boolean;
    worktreeId?: string;
    worktree?: "new-child" | "new-top-level";
    engine?: string;
    model?: string;
    effort?: string;
  }[];
}
export interface CoordinatorAnswer {
  run: string;
  gate: string;
  resolution: string;
}
type Resolve = (decision: CoordinatorAnswer) => Promise<void>;
type ShowWorktree = (runId: string, workerId: string) => Promise<void>;
const states: Record<Assignment["status"], TurnTaskState> = {
  pending: "pending",
  ready: "pending",
  dispatched: "working",
  completed: "done",
  failed: "failed",
  blocked: "waiting",
};
function Answer({
  gate,
  run,
  onResolve,
}: {
  gate: Decision;
  run: string;
  onResolve: Resolve;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = async () => {
    if (busy || !text.trim()) return;
    setBusy(true);
    setFailed(false);
    try {
      await onResolve({ run, gate: gate.id, resolution: text.trim() });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="grid min-w-0 gap-1.5"
    >
      <Field label={gate.question}>
        <Input
          value={text}
          disabled={busy}
          maxLength={4000}
          placeholder="Your decision"
          onChange={(event) => {
            setText(event.target.value);
            setFailed(false);
          }}
        />
      </Field>
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        {gate.options.map((option, i) => (
          <Button
            type="button"
            key={i}
            disabled={busy}
            aria-pressed={option === text}
            onClick={() => setText(option)}
            className="max-w-full"
          >
            <span className="truncate">{option}</span>
          </Button>
        ))}
        <Button type="submit" variant="primary" disabled={busy || !text.trim()}>
          Resolve
        </Button>
      </div>
      {failed ? (
        <FieldError message="Couldn’t save this decision. Check whether someone already answered." />
      ) : null}
    </form>
  );
}
function EarlierOutput({ messages }: { messages: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1">
      <TurnFold
        controls={id}
        open={expanded}
        summary="Earlier replies"
        meta={String(messages.length)}
        onToggle={() => setExpanded(!expanded)}
      />
      {expanded ? (
        <div id={id} className="grid min-w-0 gap-2">
          {messages.map((text, index) => (
            <Text
              key={index}
              size="meta"
              wrap
              className="whitespace-pre-wrap select-text [overflow-wrap:anywhere]"
            >
              {text}
            </Text>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function WorktreeAction({ onShow }: { onShow: () => Promise<void> }) {
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");
  const show = async () => {
    if (status === "busy") return;
    setStatus("busy");
    try {
      await onShow();
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };
  return (
    <>
      <Button
        type="button"
        variant="quiet"
        icon={FolderOpen}
        className="justify-self-start"
        disabled={status === "busy"}
        onClick={() => void show()}
      >
        Show worktree
      </Button>
      {status === "failed" ? (
        <FieldError message="Couldn’t show this worktree. Reopen the original chat and try again." />
      ) : null}
    </>
  );
}

type Retained = NonNullable<CoordinatorRun["retained"]>[number];

function isTopLevel(worker: Retained) {
  return worker.worktree === "new-top-level" && !!worker.worktreeId;
}

function RetainedWorker({
  run,
  worker,
  onShowWorktree,
}: {
  run: CoordinatorRun;
  worker: Retained;
  onShowWorktree?: ShowWorktree;
}) {
  return (
    <div className="grid min-w-0 gap-1">
      <Text size="control" weight="medium" wrap>
        {worker.title} ({worker.state})
      </Text>
      {isTopLevel(worker) ? (
        <Text size="meta" tone="muted" wrap>
          {run.objective}
        </Text>
      ) : null}
      {worker.engine ? (
        <Text size="meta" tone="muted" wrap>
          {[worker.engine, worker.model, worker.effort]
            .filter(Boolean)
            .join(" / ")}
        </Text>
      ) : null}
      {onShowWorktree &&
      typeof worker.worktreeId === "string" &&
      /^worker_[a-f0-9-]{36}$/.test(worker.worktreeId) ? (
        <WorktreeAction
          key={worker.worktreeId}
          onShow={() => onShowWorktree(run.id, worker.id)}
        />
      ) : null}
      {worker.partial ? (
        <Text size="meta" tone="muted" wrap>
          Some worker output was omitted.
        </Text>
      ) : null}
      {worker.earlier?.length ? (
        <EarlierOutput messages={worker.earlier} />
      ) : null}
      {worker.result ? (
        <Text
          size="meta"
          wrap
          className="whitespace-pre-wrap select-text [overflow-wrap:anywhere]"
        >
          {worker.result}
        </Text>
      ) : null}
    </div>
  );
}

function Run({
  run,
  current,
  onResolve,
  onShowWorktree,
}: {
  run: CoordinatorRun;
  current: boolean;
  onResolve: Resolve;
  onShowWorktree?: ShowWorktree;
}) {
  const [expanded, setExpanded] = useState<boolean>();
  const pending = run.gates.filter((g) => g.status === "pending");
  const show =
    expanded ?? (current || !!pending.length || !!run.retained?.length);
  const id = useId();
  const byId = new Map(run.tasks.map((t) => [t.id, t]));
  return (
    <div className="grid min-w-0 gap-1 px-1.5 py-1">
      <TurnFold
        summary={run.objective}
        controls={id}
        open={show}
        onToggle={() => setExpanded(!show)}
        meta={
          pending.length
            ? pending.length + " waiting"
            : run.tasks.filter((t) => t.status === "completed").length +
              " / " +
              run.tasks.length
        }
      />
      {show ? (
        <div id={id} className="grid min-w-0 gap-2">
          {run.tasks.length ? (
            <TurnTasks
              label={run.objective}
              tasks={run.tasks.map((task) => {
                const deps = task.deps
                  .map((dep) => byId.get(dep))
                  .filter((d) => d && d.status !== "completed");
                const decisions = run.gates
                  .filter((g) => g.task === task.id && g.resolution)
                  .map((g) => g.question + " — " + g.resolution);
                const note =
                  task.status === "pending" && deps.length
                    ? "Waiting for " +
                      deps.map((d) => d?.displayName).join(", ")
                    : task.status === "ready"
                      ? "Ready"
                      : null;
                return {
                  id: task.id,
                  title: task.displayName,
                  state: states[task.status],
                  depth: task.parent ? 1 : 0,
                  note: [note, ...decisions].filter(Boolean).join(", "),
                };
              })}
            />
          ) : (
            <Text tone="muted" size="meta">
              No tasks yet
            </Text>
          )}
          {run.retained?.map((worker) =>
            isTopLevel(worker) ? null : (
              <RetainedWorker
                key={worker.id}
                worker={worker}
                run={run}
                onShowWorktree={onShowWorktree}
              />
            ),
          )}
          {run.historical ? (
            <Text size="meta" tone="muted" wrap>
              Saved history. Resume this conversation to check outstanding work.
            </Text>
          ) : null}
          {pending.map((g) => (
            <div key={g.id} className="grid min-w-0 gap-1">
              <Text size="meta" tone="muted" wrap>
                {byId.get(g.task)?.displayName}
              </Text>
              {run.historical ? (
                <Text wrap>{g.question}</Text>
              ) : (
                <Answer run={run.id} gate={g} onResolve={onResolve} />
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Local run history. A decision answers the coordinator and never accepts a CLI permission. */
export function CoordinatorRuns({
  runs,
  current,
  onResolve,
  onShowWorktree,
  onAcknowledge,
}: {
  onAcknowledge?: AcknowledgeWorkers;
  runs: CoordinatorRun[];
  current?: string;
  onResolve: Resolve;
  onShowWorktree?: ShowWorktree;
}) {
  if (!runs.length) return null;
  // Worktree lineage affects presentation, never run ownership or permissions.
  const top = runs.flatMap(
    (run) =>
      run.retained?.filter(isTopLevel).map((worker) => ({ run, worker })) ?? [],
  );
  return (
    <>
      <WorkerDock
        onAcknowledge={onAcknowledge}
        rows={runs.flatMap(
          (run) =>
            run.results?.map((result) => ({
              ...result,
              objective: run.objective,
              ownerActionsAvailable: !!onAcknowledge && !run.historical,
            })) ?? [],
        )}
      />
      {top.length ? (
        <RowGroupSection title="Independent worktrees" count={top.length}>
          {top.map(({ run, worker }) => (
            <RetainedWorker
              key={run.id + "/" + worker.id}
              run={run}
              worker={worker}
              onShowWorktree={onShowWorktree}
            />
          ))}
        </RowGroupSection>
      ) : null}
      <RowGroupSection title="Coordinated work" count={runs.length}>
        {runs.map((run) => (
          <Run
            key={run.id}
            run={run}
            current={current === run.id}
            onResolve={onResolve}
            onShowWorktree={onShowWorktree}
          />
        ))}
      </RowGroupSection>
    </>
  );
}
