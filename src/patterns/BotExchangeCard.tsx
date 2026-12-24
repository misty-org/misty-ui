import { ArrowRight } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { AgentFace } from "../display/AgentFace";
import { Badge } from "../display/Badge";
import { PropertyList, type PropertyListItem } from "../display/PropertyList";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { BotIcon } from "../icons/BotIcon";
import { Disclosure } from "../layout/Disclosure";

export type BotExchangeKind = "asked" | "gave_job";

export type BotExchangeStatus = "pending" | "running" | "completed" | "failed" | "blocked";

export type BotExchangeTaint = "private" | "from_outside";

export interface BotExchangeParticipant {
  id?: string;
  name: string;
  seed?: string;
  mark?: string;
  face?: React.ReactNode;
}

export interface BotExchangeCardProps {
  /** Bot that initiated the question or delegated job. */
  sender: BotExchangeParticipant;
  /** Bot that received the question or job. */
  receiver: BotExchangeParticipant;
  /** Whether the sender asked a question ("asked") or handed off a job ("gave_job"). */
  kind: BotExchangeKind;
  /** Summary question or job prompt sent between the Bots. */
  prompt: string;
  /** Response returned by the receiving Bot. */
  response?: React.ReactNode;
  /** Current execution status of the exchange. */
  status: BotExchangeStatus;
  /** Optional custom status label replacing the default sentence-case label. */
  statusLabel?: string;
  /** Data provenance taint labels attached to the exchange. */
  taints?: readonly BotExchangeTaint[];
  /** Device where the receiving Bot ran. */
  device?: string;
  /** Elapsed duration label, e.g. "18s". */
  duration?: string;
  /** Optional run cost label, e.g. "$0.04". */
  cost?: string;
  /** Optional timestamp label. */
  timestamp?: string;
  /** Controlled open state for the expandable Details section. */
  detailsOpen?: boolean;
  /** Uncontrolled initial open state for the expandable Details section. */
  defaultDetailsOpen?: boolean;
  onDetailsOpenChange?: (open: boolean) => void;
  /** Additional metadata rows shown inside Details. */
  extraDetails?: readonly PropertyListItem[];
  className?: string;
}

const statusMeta: Record<BotExchangeStatus, { label: string; tone?: "blue" | "green" | "red" | "amber" }> = {
  pending: { label: "Pending" },
  running: { label: "Working", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
  failed: { label: "Failed", tone: "red" },
  blocked: { label: "Blocked", tone: "amber" },
};

const taintMeta: Record<BotExchangeTaint, { label: string; tone?: "amber" }> = {
  private: { label: "Private" },
  from_outside: { label: "From outside", tone: "amber" },
};

function ParticipantChip({ participant }: { participant: BotExchangeParticipant }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {participant.face ??
        (participant.mark ? (
          <AgentFace size="xs" mark={participant.mark} />
        ) : (
          <BotIcon size={20} animated={false} seed={participant.seed ?? participant.name} />
        ))}
      <Text size="control" weight="medium" tone="bright" full>
        {participant.name}
      </Text>
    </span>
  );
}

/**
 * Shared Bot-to-Bot exchange card rendered identically in both Bots' chats. Displays the sender
 * and receiver, exchange kind ("Asked" or "Gave job"), summary prompt, response body, status
 * badge, and expandable Details showing taint labels ("Private", "From outside"), device,
 * duration, and cost.
 *
 * ```tsx
 * <BotExchangeCard sender={{ name: "Planner Bot" }} receiver={{ name: "Research Bot" }}
 *   kind="asked" prompt="Check API rate limits" response="Limit is 120 requests per minute."
 *   status="completed" taints={["private", "from_outside"]} device="Studio Mac" duration="9s" cost="$0.02" />
 * ```
 */
export function BotExchangeCard({
  sender,
  receiver,
  kind,
  prompt,
  response,
  status,
  statusLabel,
  taints = [],
  device,
  duration,
  cost,
  timestamp,
  detailsOpen,
  defaultDetailsOpen = false,
  onDetailsOpenChange,
  extraDetails = [],
  className,
}: BotExchangeCardProps) {
  const statusInfo = statusMeta[status];
  const surfaceState =
    status === "running" ? "working" : status === "blocked" ? "waiting" : undefined;

  const detailItems: PropertyListItem[] = [
    {
      label: "Taint",
      value:
        taints.length > 0 ? (
          <span className="flex flex-wrap items-center justify-end gap-1">
            {taints.map((taint) => {
              const info = taintMeta[taint];
              return (
                <Badge
                  key={taint}
                  tone={info.tone}
                  variant={info.tone ? undefined : "secondary"}
                >
                  {info.label}
                </Badge>
              );
            })}
          </span>
        ) : (
          "None"
        ),
    },
    ...(device ? [{ label: "Device", value: device }] : []),
    ...(duration ? [{ label: "Duration", value: duration }] : []),
    ...(cost ? [{ label: "Cost", value: cost }] : []),
    ...(timestamp ? [{ label: "Time", value: timestamp }] : []),
    ...extraDetails,
  ];

  return (
    <Surface
      tone="card"
      edge="hairline"
      state={surfaceState}
      radius="xl"
      data-slot="bot-exchange-card"
      aria-label={`${sender.name} to ${receiver.name} exchange`}
      className={cn("grid min-w-0 gap-3 p-4", className)}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ParticipantChip participant={sender} />
          <ArrowRight aria-hidden="true" className="size-(--ui-icon-detail) shrink-0 text-cream-muted" />
          <ParticipantChip participant={receiver} />
          <Badge tone={kind === "gave_job" ? "blue" : undefined} variant={kind === "asked" ? "secondary" : undefined}>
            {kind === "asked" ? "Asked" : "Gave job"}
          </Badge>
        </div>
        <Badge tone={statusInfo.tone} variant={statusInfo.tone ? undefined : "outline"}>
          {statusLabel ?? statusInfo.label}
        </Badge>
      </div>

      <div className="grid min-w-0 gap-1">
        <Text size="caption" tone="muted" weight="medium">
          {kind === "asked" ? "Question" : "Job"}
        </Text>
        <Text size="body" tone="default" wrap>
          {prompt}
        </Text>
      </div>

      {response !== undefined && response !== null ? (
        <Surface tone="faint" radius="lg" className="grid min-w-0 gap-1 p-3">
          <Text size="caption" tone="muted" weight="medium">
            Response
          </Text>
          {typeof response === "string" ? (
            <Text size="body" tone="default" wrap>
              {response}
            </Text>
          ) : (
            response
          )}
        </Surface>
      ) : null}

      <Disclosure
        title="Details"
        kind="row"
        open={detailsOpen}
        defaultOpen={defaultDetailsOpen}
        onOpenChange={onDetailsOpenChange}
      >
        <PropertyList label="Exchange details" layout="side" items={detailItems} />
      </Disclosure>
    </Surface>
  );
}
