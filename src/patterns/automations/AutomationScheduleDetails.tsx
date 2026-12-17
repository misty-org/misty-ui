// Adapted from Orca AutomationDetailHealth, AutomationPromptDisclosure and
// automation-schedule-label. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { FieldError } from "../../controls/Field";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { automationScheduleDraft } from "./automation_schedule";

function label(expression: string) {
  const draft = automationScheduleDraft(expression);
  if (draft.preset === "hourly") {
    const minute = Number(draft.time.slice(3));
    return minute
      ? `Hourly at ${minute} min past the hour`
      : "Hourly on the hour";
  }
  if (draft.preset === "custom") return expression;
  const day = new Date(
    Date.UTC(2023, 0, Number(draft.dayOfWeek) + 1),
  ).toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" });
  const prefix =
    draft.preset === "weekly"
      ? `Every ${day}`
      : draft.preset === "weekdays"
        ? "Weekdays"
        : "Daily";
  return `${prefix} at ${draft.time} UTC`;
}

/** The last dispatch status is independent of the agent's eventual result. */
export function AutomationScheduleDetails({
  expression,
  enabled,
  next,
  last,
  error,
  offline,
  prompt,
}: {
  expression: string;
  enabled: boolean;
  next?: string;
  last?: string;
  error?: string;
  offline?: boolean;
  prompt: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const long = prompt.length > 300 || prompt.split("\n").length > 4;
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1">
        <Text size="control" wrap>
          {label(expression)}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {!enabled
            ? "Paused"
            : next
              ? "Next run " + new Date(next).toLocaleString()
              : "Waiting for next run"}
        </Text>
        {last && (
          <Text size="meta" tone="muted" wrap>
            {error ? "Last attempt " : "Last queued "}
            {new Date(last).toLocaleString()}
          </Text>
        )}
        {error && <FieldError message={error} />}
        {offline && (
          <Text size="meta" wrap>
            The selected computer is offline. Queued work waits until it
            reconnects.
          </Text>
        )}
      </div>
      <Surface
        tone="page"
        edge="hairline"
        radius="lg"
        className="flex min-w-0 flex-col gap-1 p-2"
      >
        <div className="flex min-w-0 items-center justify-between gap-1">
          <Text size="meta" tone="muted" weight="medium">
            Prompt
          </Text>
          <CopyButton label="Copy prompt" size="sm" value={prompt} />
        </div>
        <div
          className={
            long && !expanded ? "line-clamp-4" : "max-h-64 overflow-y-auto"
          }
        >
          <Text
            size="control"
            wrap
            className="whitespace-pre-wrap [overflow-wrap:anywhere]"
          >
            {prompt}
          </Text>
        </div>
        {long && (
          <Button
            variant="quiet"
            size="sm"
            className="self-start"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? "Show less" : "Show full prompt"}
          </Button>
        )}
      </Surface>
    </>
  );
}
