import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";

export type EnvironmentProvenance =
  | "default"
  | "preset"
  | "workspace"
  | "repo_config"
  | "session";

export type EnvironmentApplyTiming = "immediate" | "next_turn" | "new_session";

export interface EnvironmentFieldRowProps {
  label: string;
  value?: ReactNode;
  source: EnvironmentProvenance;
  presetName?: string;
  overridden?: boolean;
  applyTiming?: EnvironmentApplyTiming;
  blockedReason?: string;
  control?: ReactNode;
  onReset?: () => void;
}

const SOURCE_LABEL: Record<EnvironmentProvenance, string> = {
  default: "Default",
  preset: "Preset",
  workspace: "Workspace",
  repo_config: "Repo",
  session: "Session",
};

const TIMING_LABEL: Record<EnvironmentApplyTiming, string> = {
  immediate: "Immediate",
  next_turn: "Next turn",
  new_session: "New session",
};

export function EnvironmentFieldRow({
  label,
  value,
  source,
  presetName,
  overridden,
  applyTiming,
  blockedReason,
  control,
  onReset,
}: EnvironmentFieldRowProps) {
  const sourceText = source === "preset" && presetName ? `Preset: ${presetName}` : SOURCE_LABEL[source];

  return (
    <div className="flex flex-col gap-1 py-1.5 border-b border-border/60 last:border-b-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Text size="caption" weight="medium" className="truncate">
            {label}
          </Text>
          <Badge tone={source === "session" ? "blue" : source === "workspace" ? "violet" : undefined}>
            {sourceText}
          </Badge>
          {applyTiming ? (
            <Badge tone={applyTiming === "new_session" ? "amber" : undefined}>
              {TIMING_LABEL[applyTiming]}
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {control ?? (
            <Text size="caption" tone="muted" className="truncate max-w-[180px]">
              {value ?? "—"}
            </Text>
          )}
          {overridden && onReset ? (
            <IconButton
              size="md"
              label={`Reset ${label} to inherited value`}
              onClick={onReset}
            >
              <RotateCcw className="h-4 w-4" />
            </IconButton>
          ) : null}
        </div>
      </div>
      {blockedReason ? (
        <Text size="caption" className="text-tone-amber">
          {blockedReason}
        </Text>
      ) : null}
    </div>
  );
}
