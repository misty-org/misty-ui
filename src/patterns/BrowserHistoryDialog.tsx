// Adapted from Orca browser-pane/history/BrowserHistoryDialog.tsx and
// browser-history-row-removal.ts. MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { History, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { Input } from "../controls/Input";
import { Text } from "../display/Text";
import { NavRow } from "../navigation/NavRow";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import {
  browserHistoryClearSince,
  dayLabel,
  groupBrowserHistoryRowsByDay,
  listBrowserHistoryRows,
  timeFormat,
  type BrowserHistoryClearRange,
  type BrowserHistoryTools,
} from "./browser_history_rows";

export function BrowserHistoryDialog({
  tools,
  onClose,
  onSubmit,
}: {
  tools: BrowserHistoryTools;
  onClose(): void;
  onSubmit(url: string, newTab: boolean): void | boolean;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string>();
  const [range, setRange] = useState<BrowserHistoryClearRange>("all");
  const [removed, setRemoved] = useState<{ count: number; undo: () => void }>();
  const listId = useId();
  const search = useRef<HTMLInputElement>(null);
  const rows = listBrowserHistoryRows(tools.visits, query);
  const days = groupBrowserHistoryRowsByDay(rows);
  const index = Math.max(
    0,
    rows.findIndex((row) => row.url === selected),
  );
  const active = rows[index];
  const until = browserHistoryClearSince(range);
  const withinRange = tools.visits.filter(
    (row) => until === undefined || row.lastVisitedAt >= until,
  );
  useLayoutEffect(() => {
    if (active)
      document
        .getElementById(listId + "-" + index)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [active, index, listId]);
  const open = (url: string, newTab: boolean) => {
    if (tools.enabled && onSubmit(url, newTab) !== false) onClose();
  };
  const remove = (urls: string[]) => {
    const undo = tools.remove(urls);
    if (!undo) return;
    setRemoved({ count: urls.length, undo });
    setSelected(undefined);
    search.current?.focus();
  };
  const clear = () => {
    const since = browserHistoryClearSince(range);
    remove(
      tools.visits
        .filter((item) => since === undefined || item.lastVisitedAt >= since)
        .map((item) => item.url),
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent
        size="lg"
        layout="scroll"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          search.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Browser history</DialogTitle>
          <DialogDescription>
            {tools.enabled
              ? "Only pages visited in this view. Clearing history leaves open tabs alone."
              : "History is turned off in Browser settings."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-h-0 flex-col gap-2">
          <Input
            ref={search}
            type="text"
            role="combobox"
            aria-label="Search browser history"
            aria-controls={listId}
            aria-expanded={true}
            aria-activedescendant={active ? listId + "-" + index : undefined}
            autoComplete="off"
            spellCheck={false}
            value={query}
            placeholder="Search history"
            maxLength={2048}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(undefined);
            }}
            onKeyDown={(event) => {
              if (
                event.nativeEvent.isComposing ||
                event.keyCode === 229 ||
                !active
              )
                return;
              const key = event.key;
              if (key === "ArrowDown" || key === "ArrowUp") {
                event.preventDefault();
                setSelected(
                  rows[
                    (index + (key === "ArrowUp" ? -1 : 1) + rows.length) %
                      rows.length
                  ]?.url,
                );
              } else if (key === "Enter") {
                event.preventDefault();
                open(active.url, event.altKey);
              } else if (
                key === "Delete" &&
                event.shiftKey &&
                !event.altKey &&
                !event.ctrlKey &&
                !event.metaKey
              ) {
                event.preventDefault();
                event.stopPropagation();
                remove([active.url]);
              }
            }}
          />
          <div
            id={listId}
            role="listbox"
            aria-label="Pages"
            className="min-h-0 max-h-96 overflow-y-auto"
          >
            {!rows.length && (
              <Text wrap size="meta" tone="muted" className="p-2">
                {tools.visits.length
                  ? "No pages match your search."
                  : "No recent pages"}
              </Text>
            )}
            {days.map((day) => {
              const label = dayLabel(day.startsAt);
              return (
                <div role="group" aria-label={label} key={day.startsAt}>
                  <Text size="meta" tone="muted" className="px-2 py-1">
                    {label}
                  </Text>
                  {day.rows.map((entry) => (
                    <div
                      key={entry.url}
                      className="flex min-w-0 items-center gap-1"
                    >
                      <NavRow
                        tall={!!entry.title}
                        tone="page"
                        tabIndex={-1}
                        role="option"
                        id={listId + "-" + rows.indexOf(entry)}
                        selected={entry === active}
                        aria-selected={entry === active}
                        className="min-w-0 flex-1"
                        onPointerMove={() => setSelected(entry.url)}
                        onClick={(event) => open(entry.url, event.altKey)}
                      >
                        <History />
                        <span className="flex min-w-0 flex-1 flex-col text-left">
                          {entry.title && (
                            <Text size="control" className="truncate">
                              {entry.title}
                            </Text>
                          )}
                          <Text size="meta" tone="muted" className="truncate">
                            {entry.url}
                          </Text>
                        </span>
                        <Text
                          size="meta"
                          tone="muted"
                          className="shrink-0 tabular-nums"
                        >
                          {timeFormat.format(entry.lastVisitedAt)}
                        </Text>
                      </NavRow>
                      <IconButton
                        label={"Remove " + entry.url + " from history"}
                        onClick={() => remove([entry.url])}
                      >
                        <X />
                      </IconButton>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </DialogBody>
        <DialogFooter className="flex-wrap">
          {removed && tools.enabled ? (
            <>
              <Text size="meta" tone="muted" role="status">
                {removed.count === 1
                  ? "Removed one page"
                  : "Removed " + removed.count + " pages"}
              </Text>
              <Button
                onClick={() => {
                  removed.undo();
                  setRemoved(undefined);
                  search.current?.focus();
                }}
              >
                Undo
              </Button>
            </>
          ) : null}
          <ChoiceGroup
            size="sm"
            label="Clear history from"
            value={range}
            onChange={setRange}
            options={[
              { value: "hour", label: "Last hour" },
              { value: "today", label: "Today" },
              { value: "all", label: "All time" },
            ]}
          />
          <Button
            variant="quiet"
            disabled={!withinRange.length}
            onClick={clear}
          >
            Clear list
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
