// Adapted from Orca right-sidebar/checks-panel/logs/check-job-log-tail.tsx
// and github-item-dialog/inspect-pull-request/checks-tab-actions.ts.
// MIT, Copyright (c) 2026 Lovecast Inc., see NOTICE.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { RotateCw, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { FieldError } from "../../controls/Field";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";
import { Surface } from "../../display/Surface";
import { notify } from "../../feedback/Notices";
import { PaneLoading } from "../../feedback/PaneLoading";
import { useConfirmDelete } from "../../overlays/ConfirmDeleteDialog";
import {
  findInitialCheckLogDiagnostic,
  measureInitialCheckLogScrollTop,
} from "./check-log-initial-diagnostic-position";

export type CheckJob = {
  id: number;
  name: string;
  state: string;
  failedSteps: string[];
};
export type CheckViewer = { id: number; login: string };
export type CheckLogDetails = {
  jobs: CheckJob[];
  selected: number | null;
  viewer: CheckViewer | null;
  excerpt: { text: string; truncated: boolean } | null;
  logUnavailable: boolean;
  hasMore: boolean;
};
export type CheckLogSource = {
  key: string;
  canRerun: boolean;
  provider: "GitHub" | "GitLab";
  revision: string;
  current(): boolean;
  onInvalidate(clear: () => void): () => void;
  read(id?: number): Promise<CheckLogDetails>;
  rerun(job: CheckJob, viewer: CheckViewer): Promise<void>;
};
export type CheckLogLookup = (
  name: string,
  url: string,
) => CheckLogSource | undefined;

function JobOutput({ text, truncated }: { text: string; truncated: boolean }) {
  const ref = useRef<HTMLPreElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const anchor = findInitialCheckLogDiagnostic(text);
    const target = anchor && measureInitialCheckLogScrollTop(node, anchor);
    node.scrollTop =
      target ?? Math.max(0, node.scrollHeight - node.clientHeight);
  }, [text]);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Text size="meta" tone="muted">
          {truncated ? "Log excerpt · earlier output omitted" : "Job output"}
        </Text>
        <CopyButton size="sm" label="Copy visible job output" value={text} />
      </div>
      <Surface tone="well" radius="md" className="min-w-0">
        <pre
          tabIndex={0}
          ref={ref}
          aria-label="Job log"
          className="misty-scrollbar-stable m-0 max-h-60 min-w-0 select-text overflow-auto p-2 font-mono text-caption whitespace-pre"
        >
          {text}
        </pre>
      </Surface>
    </>
  );
}

export function PullRequestCheckLog({
  source,
  onRefresh,
}: {
  source: CheckLogSource;
  onRefresh?: () => void;
}) {
  const current = useRef(source);
  const generation = useRef(0);
  const [details, setDetails] = useState<CheckLogDetails>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [revision, refresh] = useState(0);
  const [selection, select] = useState<number>();
  const { confirm, dialog } = useConfirmDelete();
  useLayoutEffect(() => {
    current.current = source;
  }, [source]);
  useEffect(() => {
    const selected = current.current;
    const request = ++generation.current;
    setBusy(true);
    setError("");
    setDetails(undefined);
    const clear = selected.onInvalidate(() => {
      generation.current++;
      setDetails(undefined);
      setBusy(false);
      setError("Reopen this check in its original account.");
    });
    void selected
      .read(selection)
      .then((result) => {
        if (request === generation.current && selected.current())
          setDetails(result);
      })
      .catch(() => {
        if (request === generation.current)
          setError(
            "Couldn’t verify this job. Refresh checks and check the provider CLI sign-in.",
          );
      })
      .finally(() => {
        if (request === generation.current) setBusy(false);
      });
    return () => {
      generation.current++;
      clear();
    };
  }, [selection, revision]);
  const job = details?.jobs.find((row) => row.id === details.selected);
  const failed =
    job &&
    ["failure", "failed", "timed_out", "cancelled", "canceled"].includes(
      job.state,
    );
  const viewer = details?.viewer;
  function rerun(chosen: CheckJob, as: CheckViewer) {
    const request = generation.current;
    const impact =
      source.provider === "GitHub"
        ? "GitHub can also run dependent jobs."
        : "GitLab will create a retry.";
    void confirm({
      title: "Rerun this CI job?",
      what:
        chosen.name +
        " at " +
        source.revision.slice(0, 12) +
        " will run as @" +
        as.login +
        ". " +
        impact,
      confirmLabel: "Rerun job",
      onConfirm: async () => {
        if (
          request !== generation.current ||
          !current.current.canRerun ||
          !current.current.current()
        )
          throw new Error("Refresh checks before retrying this job.");
        setBusy(true);
        try {
          await current.current.rerun(chosen, as);
          if (request !== generation.current) return;
          setReceipt(
            "Rerun requested. Refresh checks to follow the new attempt.",
          );
          if (onRefresh) notify({ message: "CI job rerun requested." });
          onRefresh?.();
        } catch {
          if (request === generation.current)
            setReceipt(
              "Rerun unconfirmed. Check the provider before trying again.",
            );
        } finally {
          if (request === generation.current) setBusy(false);
        }
      },
    });
  }
  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="md"
      className="mx-2 mb-2 flex min-w-0 flex-col gap-2 p-2"
    >
      {busy && (
        <PaneLoading
          inline
          label={details ? "Requesting rerun" : "Loading job logs"}
        />
      )}
      {error && <FieldError message={error} />}
      {details && (
        <>
          {details.jobs.length > 1 ? (
            <OptionSelect
              aria-label="CI job"
              value={selection?.toString() ?? ""}
              placeholder="Choose a job"
              disabled={busy}
              options={details.jobs.map((row) => ({
                value: String(row.id),
                label: row.name + " · " + row.state,
              }))}
              onValueChange={(value) => {
                setReceipt("");
                select(Number(value));
              }}
            />
          ) : null}
          {details.hasMore && (
            <Text size="meta" tone="muted" wrap>
              Showing the first 100 jobs. Open the check for the full list.
            </Text>
          )}
          {job && (
            <Text size="meta" weight="medium" wrap>
              {job.name} · {job.state.replaceAll("_", " ")}
            </Text>
          )}
          {job?.failedSteps.length ? (
            <Text size="meta" tone="danger" wrap>
              {job.failedSteps.join(" · ")}
            </Text>
          ) : null}
          {details.excerpt && <JobOutput {...details.excerpt} />}
          {details.logUnavailable && (
            <Text size="meta" tone="muted" wrap>
              Logs may still be processing, expired or restricted. Open the
              check or refresh logs.
            </Text>
          )}
          {failed && source.canRerun && !viewer && (
            <Text size="meta" tone="muted" wrap>
              Sign in to the provider CLI to rerun this job.
            </Text>
          )}
        </>
      )}
      {receipt && (
        <Text role="status" size="meta" wrap>
          {receipt}
        </Text>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="quiet"
          icon={RefreshCw}
          disabled={busy}
          onClick={() => {
            setReceipt("");
            if (error) select(undefined);
            refresh((n) => n + 1);
          }}
        >
          {error ? "Retry" : "Refresh logs"}
        </Button>
        {failed && job && viewer && source.canRerun && (
          <Button
            size="sm"
            variant="secondary"
            icon={RotateCw}
            disabled={busy || !!receipt}
            onClick={() => rerun(job, viewer)}
          >
            Rerun job
          </Button>
        )}
      </div>
      {dialog}
    </Surface>
  );
}
