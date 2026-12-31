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
import { getCheckStatusLabel } from "@misty-ui/shared/patterns/review/pr-check-status-label";
import { checkList, type PullRequestCheck } from "@misty-ui/shared/patterns/review/pullRequestChecks";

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
  const { summary, tone, label, rows } = checkList(checks);
  const badge = (
    <Badge tone={tone} className="tabular-nums" aria-label={label}>
      {compact ? `${summary.passed}/${summary.total}` : label}
    </Badge>
  );
  if (compact) return badge;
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
