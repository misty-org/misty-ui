import * as Haptics from "expo-haptics";
import { ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react-native";
import { View } from "react-native";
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
} from "../../../src/patterns/bot_card_model";
import { Button } from "../controls/Button";
import { ButtonPair } from "../controls/ButtonPair";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { BotIcon } from "../icons/BotIcon";
import { Icon } from "../icons/Icon";
import { GroupRow } from "../layout/RowGroup";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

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

export interface PhoneBotCardProps extends BotCardData {
  /** Right-aligned primary Confirm or Re-sign handler. */
  onConfirm?: () => void;
  /** Override for the primary action label (defaults to "Re-sign" when needed, else "Confirm"). */
  confirmLabel?: string;
  /** Left-aligned Edit handler. */
  onEdit?: () => void;
  /** Left-aligned Cancel handler. */
  onCancel?: () => void;
  busy?: boolean;
}

/**
 * Signed Bot summary and approval card for phone. Shows the Bot face, job summary, permission
 * mode badge, default device, usual Space, web access sites, folders, teams, daily limit, automations
 * summary, and signed card provenance with Cancel/Edit on the left and Confirm/Re-sign on the right.
 */
export function PhoneBotCard({
  name,
  botSeed,
  botVariant,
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
}: PhoneBotCardProps) {
  const sigStatus = signature.status ?? "signed";
  const resolvedConfirm =
    confirmLabel ?? (sigStatus === "needs_resign" || sigStatus === "unsigned" ? "Re-sign" : "Confirm");
  const sitesText =
    listedSites.length > 0
      ? `${siteScopeLabel(siteScope)} (${listedSites.join(", ")})`
      : siteScopeLabel(siteScope);

  return (
    <View
      accessibilityLabel={`${name} card`}
      className={cn(
        "gap-3 rounded-xl border-[0.5px] bg-composer p-3.5",
        sigStatus === "needs_resign" ? "border-state-waiting" : "border-charcoal-border-strong",
      )}
    >
      <View className="flex-row items-start justify-between gap-2.5">
        <View className="min-w-0 flex-1 flex-row items-start gap-2.5">
          <View className="pt-0.5">
            <BotIcon size={24} variant={botVariant} seed={botSeed ?? name} />
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <Text size="page" weight="semibold" tone="bright" accessibilityRole="header">
              {name}
            </Text>
            <Text size="meta" tone="muted">
              {jobSummary}
            </Text>
          </View>
        </View>
        <Badge label={permissionModeLabel(permissionMode)} tone={permissionModeTone(permissionMode)} />
      </View>

      <View className="gap-0.5 rounded-xl bg-row-hover p-1">
        <GroupRow label="Default device" value={defaultDevice} />
        <GroupRow label="Usual Space" value={usualSpace} />
        <GroupRow label="Sites" value={sitesText} />
        <GroupRow label="Folders" value={folders.length > 0 ? folders.join(", ") : "None"} />
        <GroupRow label="Teams" value={teams.length > 0 ? teams.join(", ") : "Every team"} />
        <GroupRow label="Daily limit" value={formatDailyLimit(dailyLimit)} />
        <GroupRow label="Automations" value={automationsSummary} />
      </View>

      <View className="flex-row items-center gap-2 rounded-lg bg-row-hover px-3 py-2">
        <Icon
          icon={sigStatus === "signed" ? ShieldCheck : ShieldAlert}
          color={sigStatus === "signed" ? "tone-green" : "state-waiting"}
        />
        <Text
          size="meta"
          tone={sigStatus === "signed" ? "muted" : "waiting"}
          className="min-w-0 flex-1"
        >
          {signatureSummary(signature)}
        </Text>
      </View>

      {onCancel || onEdit || onConfirm ? (
        <View className="gap-2 pt-1">
          {onCancel && onEdit && onConfirm ? (
            <>
              <ButtonPair>
                <Button size="lg" variant="secondary" label="Edit" disabled={busy} onPress={onEdit} />
                <Button
                  size="lg"
                  variant="primary"
                  label={resolvedConfirm}
                  busy={busy}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onConfirm();
                  }}
                />
              </ButtonPair>
              <Button size="md" variant="quiet" label="Cancel" disabled={busy} onPress={onCancel} />
            </>
          ) : (
            <ButtonPair>
              {onCancel ? (
                <Button size="lg" variant="quiet" label="Cancel" disabled={busy} onPress={onCancel} />
              ) : null}
              {onEdit ? (
                <Button size="lg" variant="secondary" label="Edit" disabled={busy} onPress={onEdit} />
              ) : null}
              {onConfirm ? (
                <Button
                  size="lg"
                  variant="primary"
                  label={resolvedConfirm}
                  busy={busy}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onConfirm();
                  }}
                />
              ) : null}
            </ButtonPair>
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface PhoneBotApprovalCardProps {
  request: BotApprovalRequest;
  /** Called with "allow_once", "allow_for_run", or "deny". */
  onDecide: (decision: BotApprovalDecision) => void;
  disabled?: boolean;
  busy?: boolean;
}

/**
 * Cross-device Bot approval question card for phone. Keeps negative dismissal ("Don't allow")
 * on the left and positive actions ("Allow for run" and "Allow once") on the right, stacking
 * cleanly under large system text with 45pt minimum touch targets.
 */
export function PhoneBotApprovalCard({
  request,
  onDecide,
  disabled = false,
  busy = false,
}: PhoneBotApprovalCardProps) {
  const large = useLargeText();
  const decide = (decision: BotApprovalDecision) => {
    if (disabled || busy) return;
    void Haptics.selectionAsync();
    onDecide(decision);
  };

  return (
    <View
      accessibilityLabel={`${request.botName} approval request from ${request.sourceDevice}`}
      className="gap-3 rounded-xl border-[0.5px] border-state-waiting bg-composer p-3.5"
    >
      <View className="flex-row items-start gap-2.5">
        <View className="pt-0.5">
          <BotIcon size={24} state="needs_you" variant={request.botVariant} seed={request.botSeed ?? request.botName} />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text weight="semibold" tone="bright" accessibilityRole="header">
              {request.botName}
            </Text>
            <Badge label={request.sourceDevice} />
          </View>
          <Text tone="default">{request.question}</Text>
        </View>
      </View>

      {request.detail ? (
        <View className="rounded-lg bg-row-hover px-3 py-2">
          <Text size="meta" tone="muted">
            {request.detail}
          </Text>
        </View>
      ) : null}

      {request.warning ? (
        <View className="flex-row items-start gap-2 rounded-lg bg-row-hover px-3 py-2">
          <Icon icon={TriangleAlert} size="detail" color="state-waiting" />
          <Text size="meta" tone="waiting" className="min-w-0 flex-1">
            {request.warning}
          </Text>
        </View>
      ) : null}

      <View
        className={cn(
          "gap-2 pt-1",
          large ? "flex-col-reverse" : "flex-row flex-wrap items-center justify-between",
        )}
      >
        <Button
          size="md"
          variant="quiet"
          label="Don't allow"
          disabled={disabled || busy}
          onPress={() => decide("deny")}
        />
        <View className={cn("gap-2", large ? "flex-col-reverse" : "flex-row items-center")}>
          <Button
            size="md"
            variant="secondary"
            label="Allow for run"
            disabled={disabled || busy}
            onPress={() => decide("allow_for_run")}
          />
          <Button
            size="md"
            variant="primary"
            label="Allow once"
            disabled={disabled}
            busy={busy}
            onPress={() => decide("allow_once")}
          />
        </View>
      </View>
    </View>
  );
}
