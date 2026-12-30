import type { ReactNode } from "react";
import { cn } from "../class_names";
import { Text } from "../display/Text";
import { BotIcon, encodeBotMascot, type BotMascotSpec } from "../icons/BotIcon";
import { NavList, NavRow, NavRowLabel } from "../navigation/NavRow";

export interface WaitingAgentSuggestion {
  id: string;
  label: string;
  detail?: string;
  icon?: ReactNode;
  onSelect(): void;
}

interface WaitingAgentSpec {
  id: string;
  size: number;
  delay: string;
  mascot: BotMascotSpec;
}

const waitingCrew: readonly WaitingAgentSpec[] = [
  {
    id: "waiting-scout",
    size: 36,
    delay: "0s",
    mascot: { shape: "pillow", color: "#2e7cf6", eyewear: "none", accessory: "antenna" },
  },
  {
    id: "waiting-sprout",
    size: 44,
    delay: "-0.65s",
    mascot: { shape: "cloud", color: "#f2a43b", eyewear: "none", accessory: "leaf" },
  },
  {
    id: "waiting-buddy",
    size: 52,
    delay: "-1.3s",
    mascot: { shape: "squircle", color: "#43b3a0", eyewear: "none", accessory: "headphones" },
  },
  {
    id: "waiting-sage",
    size: 44,
    delay: "-1.95s",
    mascot: { shape: "orb", color: "#8054f0", eyewear: "glasses", accessory: "none" },
  },
  {
    id: "waiting-berry",
    size: 36,
    delay: "-2.6s",
    mascot: { shape: "gumdrop", color: "#e84a9b", eyewear: "none", accessory: "none" },
  },
];

/**
 * Shown when a pane has no tabs open: a small collection of Misty's agents gently bobbing happily
 * on GPU-only CSS transforms while waiting for the user to jump somewhere, with optional quick
 * recommendations underneath.
 */
export function WaitingAgents({
  message = "Waiting for you to jump somewhere.",
  suggestions,
  actions,
  className,
}: {
  message?: string;
  suggestions?: readonly WaitingAgentSuggestion[];
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="waiting-agents"
      className={cn(
        "relative flex size-full flex-col items-center justify-center gap-4 bg-charcoal-bg px-6 text-center select-none",
        className,
      )}
    >
      <div className="flex items-end justify-center gap-3" aria-hidden="true">
        {waitingCrew.map((agent) => (
          <span
            key={agent.id}
            className="misty-waiting-agent inline-flex shrink-0"
            style={{ animationDelay: agent.delay }}
          >
            <BotIcon
              seed={agent.id}
              variant={encodeBotMascot(agent.mascot)}
              animated={false}
              size={agent.size}
            />
          </span>
        ))}
      </div>
      {message ? (
        <Text size="meta" tone="muted">
          {message}
        </Text>
      ) : null}
      {suggestions && suggestions.length > 0 ? (
        <NavList className="w-full max-w-64 text-left">
          {suggestions.map((item) => (
            <NavRow key={item.id} compact tone="page" onClick={item.onSelect}>
              {item.icon ? (
                <span className="flex shrink-0 items-center justify-center">{item.icon}</span>
              ) : null}
              <NavRowLabel className="flex-1">{item.label}</NavRowLabel>
              {item.detail ? (
                <Text as="span" bare size="caption" tone="muted" className="shrink-0">
                  {item.detail}
                </Text>
              ) : null}
            </NavRow>
          ))}
        </NavList>
      ) : null}
      {actions ? <div className="flex items-center justify-center">{actions}</div> : null}
    </div>
  );
}
