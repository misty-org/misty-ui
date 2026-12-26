import { ShieldAlert, ShieldCheck } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { AgentFace } from "../display/AgentFace";
import { Badge } from "../display/Badge";
import { PropertyList, type PropertyListItem } from "../display/PropertyList";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { BotIcon } from "../icons/BotIcon";
import {
  formatDailyLimit,
  permissionModeLabel,
  permissionModeTone,
  signatureSummary,
  siteScopeLabel,
  type BotApprovalDecision,
  type BotApprovalRequest,
  type BotCardData,
  type BotCardSignature,
  type BotDailyLimit,
  type BotPermissionMode,
  type BotSignatureStatus,
  type BotSiteScope,
} from "./bot_card_model";

export {
  formatDailyLimit,
  permissionModeLabel,
  permissionModeTone,
  signatureSummary,
  siteScopeLabel,
  type BotApprovalDecision,
  type BotApprovalRequest,
  type BotCardData,
  type BotCardSignature,
  type BotDailyLimit,
  type BotPermissionMode,
  type BotSignatureStatus,
  type BotSiteScope,
};

export interface BotCardProps extends BotCardData {
  /** Custom Bot face element overriding the default 24px BotIcon or AgentFace. */
  face?: React.ReactNode;
  /** Primary right-aligned confirmation or re-sign handler. */
  onConfirm?: () => void;
  /** Override for the primary action label (defaults to "Re-sign" when needed, else "Confirm"). */
  confirmLabel?: string;
  /** Left-aligned Edit handler. */
  onEdit?: () => void;
  /** Left-aligned Cancel handler. */
  onCancel?: () => void;
  /** Disables action buttons while saving or signing. */
  busy?: boolean;
  className?: string;
}

/**
 * Signed Bot approval and summary card displaying the Bot's face, job summary, permission mode,
 * default device, usual Space, web access scope and listed sites, folders, teams, daily limit,
 * automations summary, and signed card provenance. Left-aligns Cancel and Edit; right-aligns
 * the text-only primary Confirm or Re-sign action.
 *
 * ```tsx
 * <BotCard name="Release Bot" jobSummary="Prepares release notes" permissionMode="ask"
 *   defaultDevice="MacBook Pro" usualSpace="Engineering" siteScope="my_sites"
 *   listedSites={["github.com"]} folders={["/code/misty"]} teams={["Website"]} dailyLimit={{ workingTime: "2 hours", dollars: "$15" }}
 *   automationsSummary="Weekdays at 09:00" signature={{ version: 3, signerDevice: "MacBook Pro" }}
 *   onCancel={close} onEdit={edit} onConfirm={confirm} />
 * ```
 */
export function BotCard({
  name,
  botSeed,
  botVariant,
  engineMark,
  face,
  jobSummary,
  permissionMode,
  defaultDevice,
  usualSpace,
  siteScope,
  listedSites = [],
  folders,
  teams,
  dailyLimit,
  automationsSummary,
  signature,
  onConfirm,
  confirmLabel,
  onEdit,
  onCancel,
  busy = false,
  className,
}: BotCardProps) {
  const sigStatus = signature.status ?? "signed";
  const resolvedConfirmLabel =
    confirmLabel ?? (sigStatus === "needs_resign" || sigStatus === "unsigned" ? "Re-sign" : "Confirm");

  const sitesValue =
    listedSites.length > 0 ? (
      <span className="flex min-w-0 flex-wrap items-center justify-end gap-1">
        <Badge variant="outline">{siteScopeLabel(siteScope)}</Badge>
        <Text size="meta" tone="muted" full>
          {listedSites.join(", ")}
        </Text>
      </span>
    ) : (
      <Badge variant="outline">{siteScopeLabel(siteScope)}</Badge>
    );

  const facts: PropertyListItem[] = [
    { label: "Default device", value: defaultDevice },
    { label: "Usual Space", value: usualSpace },
    { label: "Sites", value: sitesValue },
    { label: "Folders", value: folders.length > 0 ? folders.join(", ") : "None" },
    { label: "Teams", value: teams.length > 0 ? teams.join(", ") : "Every team" },
    { label: "Daily limit", value: formatDailyLimit(dailyLimit) },
    { label: "Automations", value: automationsSummary },
  ];

  const hasActions = Boolean(onCancel || onEdit || onConfirm);

  return (
    <Surface
      tone="card"
      edge="hairline"
      state={sigStatus === "needs_resign" ? "waiting" : undefined}
      radius="xl"
      data-slot="bot-card"
      aria-label={`${name} card`}
      className={cn("grid min-w-0 gap-4 p-4", className)}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 flex shrink-0 items-center justify-center">
            {face ??
              (engineMark ? (
                <AgentFace size="sm" mark={engineMark} />
              ) : (
                <BotIcon size={24} animated={false} variant={botVariant} seed={botSeed ?? name} />
              ))}
          </div>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <Text size="control" weight="semibold" tone="bright" full>
              {name}
            </Text>
            <Text size="meta" tone="muted" wrap>
              {jobSummary}
            </Text>
          </div>
        </div>
        <Badge tone={permissionModeTone(permissionMode)}>
          {permissionModeLabel(permissionMode)}
        </Badge>
      </div>

      <PropertyList label={`${name} summary`} layout="grouped" items={facts} />

      <Surface
        tone="faint"
        radius="lg"
        data-slot="bot-card-signature"
        className="flex min-w-0 items-center gap-2 px-3 py-2"
      >
        {sigStatus === "signed" ? (
          <ShieldCheck aria-hidden="true" className="size-(--ui-icon) shrink-0 text-tone-green" />
        ) : (
          <ShieldAlert aria-hidden="true" className="size-(--ui-icon) shrink-0 text-state-waiting" />
        )}
        <Text size="meta" tone={sigStatus === "signed" ? "muted" : "waiting"} full className="min-w-0 flex-1">
          {signatureSummary(signature)}
        </Text>
      </Surface>

      {hasActions ? (
        <div
          data-slot="bot-card-actions"
          className="flex flex-wrap items-center justify-between gap-2 pt-1"
        >
          <div className="flex items-center gap-2">
            {onCancel ? (
              <Button variant="quiet" disabled={busy} onClick={onCancel}>
                Cancel
              </Button>
            ) : null}
            {onEdit ? (
              <Button variant="secondary" disabled={busy} onClick={onEdit}>
                Edit
              </Button>
            ) : null}
          </div>
          {onConfirm ? (
            <Button variant="primary" disabled={busy} onClick={onConfirm}>
              {resolvedConfirmLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </Surface>
  );
}
