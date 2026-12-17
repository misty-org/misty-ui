// Adapted from Orca's AutomationRunHistory, AutomationRunIdentityCell and
// AutomationRunResultCell. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useEffect, useId, useRef } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import type { AutomationRunInspection } from "./automation_run_content";
import { AutomationRunOutput } from "./AutomationRunOutput";
import { Button } from "../../controls/Button";
import { FieldError } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  getAutomationRunHistoryArrowTarget,
  isAutomationRunHistoryArrowKey,
  shouldHandleAutomationRunHistoryKey,
} from "./automation_run_keyboard";

export type AutomationHistoryRow = {
  id: string;
  automatic: boolean;
  at: string;
  result: string;
  onOpen?: () => void;
  inspection?: AutomationRunInspection;
};

export type AutomationRunHistoryProps = {
  expanded: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  runs?: readonly AutomationHistoryRow[];
  error?: string;
};

/** Each request has its own private thread. A missing or withdrawn request
 * can still have an attempt time, even when there's no thread to open. */
export function AutomationRunHistory({
  expanded,
  onToggle,
  onRefresh,
  onLoadMore,
  loadingMore,
  runs,
  error,
}: AutomationRunHistoryProps) {
  const id = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const loading = expanded && !runs && !error;
  // Orca AutomationRunsTable requests once when the last ten rows are near.
  const requested = useRef(false);
  useEffect(() => {
    if (!loadingMore) requested.current = false;
  }, [loadingMore, runs?.length, expanded]);
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex min-w-0 items-center justify-between gap-1">
        <Button
          variant="quiet"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={onToggle}
        >
          {expanded ? <ChevronDown /> : <ChevronRight />}
          Run history
        </Button>
        {expanded && (
          <IconButton
            label="Refresh run history"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw />
          </IconButton>
        )}
      </div>
      <div id={id} hidden={!expanded} aria-busy={loading}>
        {error ? (
          <FieldError message={error} />
        ) : loading ? (
          <PaneLoading label="Loading run history" />
        ) : expanded && runs?.length === 0 ? (
          <Text size="meta" tone="muted" wrap>
            No runs recorded yet.
          </Text>
        ) : expanded && runs ? (
          <ul
            aria-label="Recent schedule runs"
            onScroll={(event) => {
              const {
                clientHeight,
                scrollHeight,
                scrollTop,
                firstElementChild,
              } = event.currentTarget;
              const rowHeight =
                firstElementChild?.getBoundingClientRect().height ?? 0;
              const nearEnd =
                scrollHeight - scrollTop - clientHeight < rowHeight * 10;
              if (onLoadMore && !loadingMore && nearEnd && !requested.current) {
                requested.current = true;
                onLoadMore();
              }
            }}
            className="max-h-64 min-w-0 overflow-y-auto"
          >
            {runs.map((run) => {
              const date = new Date(run.at).toLocaleString();
              const trigger = run.automatic ? "Scheduled" : "Manual";
              const content = (
                <>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <Text size="control" weight="medium" wrap>
                      {run.result}
                    </Text>
                    <Text size="meta" tone="muted" wrap>
                      {trigger} <time dateTime={run.at}>{date}</time>
                    </Text>
                  </span>
                  {run.onOpen && (
                    <ArrowUpRight aria-hidden className="size-4 shrink-0" />
                  )}
                </>
              );
              const row =
                "flex min-h-12 w-full min-w-0 items-center gap-2 px-2 py-1";
              return (
                <li key={run.id}>
                  {run.onOpen ? (
                    <Pressable
                      wash="row"
                      className={row}
                      aria-label={`Open thread for ${trigger.toLowerCase()} run ${date}, ${run.result}`}
                      onClick={run.onOpen}
                      ref={(node) => {
                        if (node) buttons.current.set(run.id, node);
                        else buttons.current.delete(run.id);
                      }}
                      onKeyDown={(event) => {
                        if (
                          !isAutomationRunHistoryArrowKey(event.key) ||
                          !shouldHandleAutomationRunHistoryKey(event)
                        )
                          return;
                        const next = getAutomationRunHistoryArrowTarget({
                          runs: runs.filter((candidate) => candidate.onOpen),
                          selectedRunId: run.id,
                          key: event.key,
                        });
                        if (!next) return;
                        event.preventDefault();
                        event.stopPropagation();
                        buttons.current.get(next.id)?.focus();
                      }}
                    >
                      {content}
                    </Pressable>
                  ) : (
                    <div className={row}>{content}</div>
                  )}
                  {run.inspection && (
                    <AutomationRunOutput
                      key={run.inspection.key}
                      source={run.inspection}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
        {expanded && onLoadMore && (
          <Button
            variant="quiet"
            onClick={onLoadMore}
            disabled={loadingMore}
            aria-busy={loadingMore}
          >
            Load older runs
          </Button>
        )}
      </div>
    </div>
  );
}
