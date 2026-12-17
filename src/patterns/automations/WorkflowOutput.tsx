// Adapted from T3 Code WorkflowRunFeed ResultLines (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { WorkflowTiming, type WorkflowStepTiming } from "./WorkflowTiming";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { Text } from "../../display/Text";

/** Show the exact branch mapping before the user starts a parallel run. */
export function WorkflowResultPreview({
  fields,
  join,
}: {
  fields?: readonly { branch: number; name?: string }[];
  join?: readonly string[];
}) {
  const format = fields
    ? JSON.stringify(
        fields[0]?.name
          ? Object.fromEntries(
              fields.map(({ branch, name }) => [
                name!,
                "[Branch " + branch + "]",
              ]),
            )
          : fields.map(({ branch }) => "[Branch " + branch + "]"),
        null,
        2,
      )
    : join?.map((part, i) => (i ? "[Branch " + i + "]" : "") + part).join("");
  return (
    <div className="grid min-w-0 gap-1">
      <Text size="meta" wrap>
        {format
          ? "The server saves this format with the run. Check results after every step finishes to combine the final replies locally."
          : "After every step finishes, check results to combine final replies locally in branch order."}
      </Text>
      {format && (
        <Text
          size="meta"
          tone="muted"
          wrap
          className="font-mono whitespace-pre-wrap break-words"
        >
          {format}
        </Text>
      )}
    </div>
  );
}

export interface WorkflowOutputSource {
  key: string;
  prior?: { name: string; branch?: number; approval: string };
  current(): boolean;
  onInvalidate(clear: () => void): () => void;
  read(
    signal: AbortSignal,
    timing?: (steps: readonly WorkflowStepTiming[]) => void,
  ): Promise<string>;
}

export function WorkflowOutput({ source }: { source: WorkflowOutputSource }) {
  const prior = source.prior;
  const request = useRef<AbortController | null>(null);
  const [state, setState] = useState<{
    text?: string;
    timing?: readonly WorkflowStepTiming[];
    error?: boolean;
    busy?: boolean;
  }>({});
  function clear() {
    request.current?.abort();
    request.current = null;
    setState({});
  }
  useLayoutEffect(() => source.onInvalidate(clear), [source]);
  useLayoutEffect(() => () => request.current?.abort(), []);
  async function read() {
    if (request.current || !source.current()) return;
    const controller = new AbortController();
    request.current = controller;
    setState({ busy: true });
    try {
      let timing: readonly WorkflowStepTiming[] | undefined;
      const text = await source.read(controller.signal, (steps) => {
        timing = steps;
      });
      if (!controller.signal.aborted)
        setState(source.current() ? { text, timing } : {});
    } catch {
      if (!controller.signal.aborted)
        setState(source.current() ? { error: true } : {});
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  return (
    <div className="grid min-w-0 gap-2">
      {prior && (
        <Text size="meta" wrap weight="medium">
          {prior.branch ? "Branch " + prior.branch + " / " : ""}
          {prior.name}
        </Text>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={state.busy} onClick={read}>
          {prior ? "Check previous reply" : "Check results"}
        </Button>
        {state.text && (
          <CopyButton
            label={prior ? "Copy previous reply" : "Copy workflow result"}
            value={state.text}
          />
        )}
        {(state.busy || state.text) && (
          <Button variant="quiet" onClick={clear}>
            {state.busy ? "Cancel" : prior ? "Hide reply" : "Hide result"}
          </Button>
        )}
      </div>
      {state.timing && <WorkflowTiming steps={state.timing} />}
      {state.text && (
        <Text className="whitespace-pre-wrap break-words" wrap>
          {state.text}
        </Text>
      )}
      {state.error && (
        <Text tone="muted" size="meta" wrap>
          {prior
            ? "The previous reply is unavailable. Check the thread before approving."
            : "Complete results are unavailable. Check the thread for pending, changed or failed steps."}
        </Text>
      )}
    </div>
  );
}
