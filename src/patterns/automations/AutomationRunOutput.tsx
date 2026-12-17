// Adapted from Orca's runs/AutomationRunDetailsPage and use-full-automation-run.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { FieldError } from "../../controls/Field";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  formatAutomationCost,
  formatAutomationTokens,
  getAutomationRunContent,
  type AutomationRunInspection,
  type AutomationRunOutputData,
} from "./automation_run_content";

const labels = {
  failed: "Agent reported an error",
  running: "In progress",
  waiting: "Waiting for a reply",
  stopped: "Stopped",
  completed: "Saved reply",
};

function usage(run: AutomationRunOutputData) {
  const details: string[] = [];
  if (run.model) details.push(run.model);
  if (run.durationMs !== undefined) {
    const seconds = run.durationMs / 1000;
    details.push(
      seconds < 1 ? run.durationMs + " ms" : seconds.toFixed(1) + " s",
    );
  }
  if (run.input !== undefined)
    details.push(formatAutomationTokens(run.input) + " input tokens");
  if (run.output !== undefined)
    details.push(formatAutomationTokens(run.output) + " output tokens");
  if (run.costUsd !== undefined)
    details.push(formatAutomationCost(run.costUsd) + " estimated");
  return details.join(", ");
}

function SavedText({
  label,
  copyLabel,
  content,
  current,
}: {
  label: string;
  copyLabel: string;
  content: string;
  current(): boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center justify-between gap-1">
        <Text size="meta" weight="medium" wrap>
          {label}
        </Text>
        <CopyButton
          size="sm"
          label={copyLabel}
          onCopy={async () => {
            if (!current()) throw new Error("Run unavailable");
            await navigator.clipboard.writeText(content);
          }}
        />
      </div>
      <div className="max-h-56 overflow-y-auto">
        <Text
          bare
          size="control"
          className="select-text whitespace-pre-wrap [overflow-wrap:anywhere]"
        >
          {content}
        </Text>
      </div>
    </div>
  );
}

function SavedOutput({
  run,
  current,
}: {
  run: AutomationRunOutputData;
  current(): boolean;
}) {
  const details = usage(run);
  const content = getAutomationRunContent(run, "");
  return (
    <Surface
      tone="page"
      radius="lg"
      edge="hairline"
      className="flex min-w-0 flex-col gap-2 p-2"
    >
      <SavedText
        label="Run prompt"
        copyLabel="Copy run prompt"
        content={run.prompt}
        current={current}
      />
      {run.promptChanged && (
        <Text size="meta" tone="muted" wrap>
          The current schedule has a different prompt. Review it before
          rerunning.
        </Text>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <Text
          size="control"
          tone={run.state === "failed" ? "danger" : "default"}
          weight="medium"
          wrap
        >
          {labels[run.state]}
        </Text>
        {details && (
          <Text size="meta" tone="muted" wrap>
            {details}
          </Text>
        )}
      </div>
      {content ? (
        <SavedText
          label={run.state === "failed" ? "Error" : "Output"}
          copyLabel="Copy run output"
          content={content}
          current={current}
        />
      ) : (
        <Text size="meta" tone="muted" wrap>
          {run.state === "running" || run.state === "waiting"
            ? "No saved text yet. Refresh output to check again."
            : "No text was saved for this run."}
        </Text>
      )}
    </Surface>
  );
}

type ReadState = "loading" | "failed" | AutomationRunOutputData;

export function AutomationRunOutput({
  source,
}: {
  source: AutomationRunInspection;
}) {
  const id = useId();
  const [result, setResult] = useState<ReadState>();
  const request = useRef<AbortController | null>(null);
  const expanded = result !== undefined;
  function clear() {
    request.current?.abort();
    request.current = null;
    setResult(undefined);
  }
  // Parent keys this component by the captured authority, version and attempt.
  // Dropping the detail on hide avoids carrying sensitive text across a lock.
  useEffect(() => {
    function onVisibility() {
      if (document.hidden) clear();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      request.current?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  useEffect(
    () => (expanded ? source.onInvalidate(clear) : undefined),
    [source, expanded],
  );
  async function inspect() {
    request.current?.abort();
    if (!source.current()) return clear();
    const controller = new AbortController();
    request.current = controller;
    setResult("loading");
    try {
      const output = await source.read(controller.signal);
      if (!controller.signal.aborted)
        setResult(source.current() ? output : undefined);
    } catch {
      if (!controller.signal.aborted)
        setResult(source.current() ? "failed" : undefined);
    }
  }
  if (!source.current()) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <Button
          size="sm"
          variant="quiet"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={expanded ? clear : inspect}
          icon={expanded ? ChevronDown : ChevronRight}
        >
          {expanded ? "Hide output" : "Inspect output"}
        </Button>
        {expanded && result !== "loading" && (
          <Button size="sm" variant="quiet" icon={RefreshCw} onClick={inspect}>
            {result === "failed" ? "Retry reading output" : "Refresh output"}
          </Button>
        )}
      </div>
      <div id={id} hidden={!expanded} aria-busy={result === "loading"}>
        {result === "loading" ? (
          <PaneLoading label="Reading saved run output" />
        ) : result === "failed" ? (
          <FieldError message="Couldn’t verify this run’s output. Refresh run history or open the original thread." />
        ) : result ? (
          <SavedOutput run={result} current={source.current} />
        ) : null}
      </div>
    </div>
  );
}
