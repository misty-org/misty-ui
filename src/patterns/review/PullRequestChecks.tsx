// Adapted from Orca's checks panel, PR toolbar and summary. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleMinus,
  CircleX,
  Clock,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { Button } from "../../controls/Button";
import {
  PullRequestCheckLog,
  type CheckLogLookup,
} from "./PullRequestCheckLog";
export type {
  CheckLogLookup,
  CheckLogSource,
  CheckJob,
  CheckViewer,
  CheckLogDetails,
} from "./PullRequestCheckLog";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { RowGroup } from "../../layout/RowGroup";
import { assignUniqueListKeys } from "./details-list-keys";
import { sortChecksBySeverity } from "./pr-check-severity-order";
import { getCheckStatusLabel } from "./pr-check-status-label";
import {
  classifyCheckOutcome,
  getProviderChecksLabel,
  getProviderChecksOutcome,
  summarizeProviderChecks,
} from "./provider-check-summary";
import type { PRCheckDetail } from "./types";

export type PullRequestCheck = {
  name: string;
  status: string;
  providerStatus?: string | null;
  url?: string | null;
};

// Native clients prior to providerStatus return pass / fail / pending.
function detail(check: PullRequestCheck): PRCheckDetail {
  const state = (check.providerStatus || check.status).toLowerCase();
  let conclusion: PRCheckDetail["conclusion"];
  switch (state) {
    case "successful":
    case "success":
    case "pass":
      conclusion = "success";
      break;
    case "failed":
    case "failure":
    case "fail":
    case "error":
    case "stale":
    case "startup_failure":
      conclusion = "failure";
      break;
    case "stopped":
    case "canceled":
    case "cancelled":
      conclusion = "cancelled";
      break;
    case "manual":
    case "action_required":
      conclusion = "action_required";
      break;
    case "timed_out":
    case "skipped":
    case "neutral":
      conclusion = state;
      break;
    case "completed":
      conclusion = "neutral";
      break;
    default:
      conclusion = "pending";
  }
  const status =
    conclusion !== "pending"
      ? "completed"
      : state === "queued"
        ? "queued"
        : "in_progress";
  return { name: check.name, status, conclusion, url: check.url ?? null };
}

const presentation = {
  success: [CircleCheck, "text-tone-green"],
  failure: [CircleX, "text-tone-red"],
  cancelled: [CircleX, "text-ink-muted"],
  timed_out: [CircleX, "text-tone-red"],
  neutral: [CircleDashed, "text-ink-muted"],
  skipped: [CircleMinus, "text-ink-muted"],
  action_required: [AlertTriangle, "text-tone-amber"],
  pending: [Clock, "text-tone-amber"],
} as const;

// Orca shared/source-control/checks/pr-checks-fix-prompt.ts, using the
// same provider aliases and human-readable statuses as the visible rows.
export function brokenPullRequestChecks(checks: readonly PullRequestCheck[]) {
  return checks
    .map(detail)
    .filter((check) => classifyCheckOutcome(check) === "failed")
    .map((check) => ({
      name: check.name,
      status: getCheckStatusLabel(check),
      url: check.url,
    }));
}

export interface PullRequestChecksProps {
  /** Reveal this PR’s full list and return focus to the checks heading. */
  revealRef?: Ref<() => void>;
  checks: readonly PullRequestCheck[];
  /** A single badge in the pull request list. */
  compact?: boolean;
  onOpen?: (url: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  draftAction?: ReactNode;
  inspection?: CheckLogLookup;
}

export function PullRequestChecks({
  revealRef,
  checks,
  compact,
  onOpen,
  onRefresh,
  refreshing,
  draftAction,
  inspection,
}: PullRequestChecksProps) {
  const [open, setOpen] = useState(true);
  const [selected, setSelected] = useState<string>();
  const heading = useRef<HTMLButtonElement>(null);
  useImperativeHandle(revealRef, () => () => {
    if (!heading.current?.isConnected) return;
    setOpen(true);
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView?.({ block: "nearest" });
  });
  if (!checks.length) return null;
  const list = checks.map(detail);
  const summary = summarizeProviderChecks(list);
  const outcome = getProviderChecksOutcome(summary);
  const tone =
    outcome === "success"
      ? "green"
      : outcome === "failure"
        ? "red"
        : outcome === "pending"
          ? "amber"
          : undefined;
  const label = getProviderChecksLabel(summary);
  const badge = (
    <Badge tone={tone} className="tabular-nums" aria-label={label}>
      {compact ? `${summary.passed}/${summary.total}` : label}
    </Badge>
  );
  if (compact) return badge;
  const rows = assignUniqueListKeys(sortChecksBySeverity(list), (check) =>
    JSON.stringify([check.name, check.url]),
  );
  const showLinks =
    onOpen && rows.some(({ item }) => /^https?:\/\//i.test(item.url ?? ""));
  return (
    <section aria-label="Checks" className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <Pressable
          wash="row"
          aria-expanded={open}
          ref={heading}
          onClick={() => {
            setOpen(!open);
            setSelected(undefined);
          }}
          className="flex min-h-6 min-w-0 items-center gap-1 rounded-md px-1 py-0.5"
        >
          <Text size="meta" weight="medium">
            Checks ({summary.total})
          </Text>
          {open ? (
            <ChevronDown aria-hidden className="size-(--ui-icon-detail)" />
          ) : (
            <ChevronRight aria-hidden className="size-(--ui-icon-detail)" />
          )}
        </Pressable>
        {badge}
        {summary.failed > 0 && draftAction}
        {onRefresh && (
          <IconButton
            label="Refresh checks"
            className="ml-auto"
            size="sm"
            disabled={refreshing}
            onClick={onRefresh}
          >
            <RefreshCw />
          </IconButton>
        )}
      </div>
      {open && (
        <RowGroup as="ul">
          {rows.map(({ item: check, key }) => {
            const [Icon, color] = presentation[check.conclusion ?? "pending"];
            const url = check.url;
            const source = url ? inspection?.(check.name, url) : undefined;
            const scope =
              source &&
              JSON.stringify([key, source.key, check.status, check.conclusion]);
            const expanded = !!source && selected === scope;
            return (
              <li key={key} className="min-w-0">
                <div className="flex min-h-8 min-w-0 items-center gap-2 px-2 py-1">
                  <Icon aria-hidden className={`size-4 shrink-0 ${color}`} />
                  <OverflowFadeText className="min-w-0 flex-1 text-control">
                    {check.name}
                  </OverflowFadeText>
                  <Text size="caption" tone="muted">
                    {getCheckStatusLabel(check)}
                  </Text>
                  {source && (
                    <Button
                      size="sm"
                      variant="quiet"
                      disabled={refreshing}
                      aria-expanded={expanded}
                      aria-label={
                        expanded
                          ? "Hide logs for " + check.name
                          : "View logs for " + check.name
                      }
                      onClick={() => setSelected(expanded ? undefined : scope)}
                    >
                      {expanded ? "Hide logs" : "Logs"}
                    </Button>
                  )}
                  {url && /^https?:\/\//i.test(url) && onOpen ? (
                    <IconButton
                      size="sm"
                      label={`Open ${check.name}`}
                      onClick={() => onOpen(url)}
                    >
                      <ExternalLink />
                    </IconButton>
                  ) : showLinks ? (
                    <span aria-hidden className="size-6 shrink-0" />
                  ) : null}
                </div>
                {expanded && (
                  <PullRequestCheckLog
                    key={scope}
                    source={source}
                    onRefresh={onRefresh}
                  />
                )}
              </li>
            );
          })}
        </RowGroup>
      )}
    </section>
  );
}
