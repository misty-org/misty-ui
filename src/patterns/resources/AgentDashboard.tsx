// Orca dashboard/board/{AgentKanbanBoard,agent-board-projection,
// agent-board-filtering}. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, useState, type Ref } from "react";
import { Bot, RefreshCw, SquareTerminal } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { SearchField } from "../../controls/SearchField";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";

const lanes = [
  ["attention", "Needs attention"],
  ["working", "Working"],
  ["done", "Done"],
  ["idle", "Idle"],
] as const;

export interface DashboardAgent {
  id: string;
  source: "thread" | "terminal";
  title: string;
  agent: string;
  detail: string;
  lane: (typeof lanes)[number][0];
  onOpen(): void;
}

interface Props {
  cards: readonly DashboardAgent[];
  onClose(): void;
  onRefresh(): void;
  onMore?: () => void;
  busy: boolean;
  failed?: string;
  blocked?: boolean;
  shortcutRef?: Ref<HTMLDivElement>;
}

/** A board of authorized sessions. Cards reveal an existing session only. */
export function AgentDashboard({
  cards,
  busy,
  failed,
  blocked,
  onRefresh,
  onClose,
  onMore,
  shortcutRef,
}: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [showIdle, setShowIdle] = useState(false);
  const [source, setSource] = useState<"thread" | "terminal" | "all">("all");
  const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = cards.filter((card) => {
    if (source !== "all" && card.source !== source) return false;
    const text = [card.agent, card.title, card.detail]
      .join(" ")
      .toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const idle = filtered.filter((row) => row.lane === "idle").length;
  const includeIdle = showIdle || terms.length > 0;
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        size="xl"
        tone="page"
        layout="scroll"
        ref={shortcutRef}
        onKeyDown={(event) => {
          if (
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229 ||
            event.altKey ||
            event.shiftKey ||
            event.metaKey === event.ctrlKey ||
            event.code !== "KeyK"
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          field.current?.focus();
          field.current?.select();
        }}
      >
        <DialogHeader>
          <DialogTitle>Agent dashboard</DialogTitle>
          <DialogDescription className="sr-only">
            Review your agent threads and local terminal sessions in this
            workspace.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="@container/agents flex min-w-0 flex-col gap-3 p-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <SearchField
                ref={field}
                aria-label="Find agent sessions"
                placeholder="Find agent sessions"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                containerClassName="min-w-0 flex-1 basis-48"
              />
              <ChoiceGroup
                label="Session source"
                value={source}
                options={[
                  { value: "all", label: "All" },
                  { value: "thread", label: "Threads" },
                  { value: "terminal", label: "Shells" },
                ]}
                onChange={setSource}
              />
              <Button
                variant="quiet"
                aria-pressed={includeIdle}
                disabled={!!terms.length}
                onClick={() => setShowIdle(!showIdle)}
              >
                {includeIdle ? "Hide idle" : "Show idle"} ({idle})
              </Button>
              <IconButton
                label="Refresh agent sessions"
                disabled={busy}
                onClick={onRefresh}
              >
                <RefreshCw />
              </IconButton>
            </div>
            {failed && (
              <Text role="alert" size="control" tone="waiting" wrap>
                {failed}
              </Text>
            )}
            {busy && !cards.length ? (
              <PaneLoading inline label="Checking agent sessions" />
            ) : (
              <div
                className={
                  includeIdle
                    ? "grid min-w-0 gap-3 @lg/agents:grid-cols-2 @3xl/agents:grid-cols-4"
                    : "grid min-w-0 gap-3 @2xl/agents:grid-cols-3"
                }
              >
                {lanes.map(([lane, label]) => {
                  if (lane === "idle" && !includeIdle) return null;
                  const rows = filtered.filter((card) => card.lane === lane);
                  return (
                    <section
                      aria-label={label}
                      key={lane}
                      className="flex min-w-0 flex-col gap-1"
                    >
                      <div className="flex items-center gap-2 px-1 py-1">
                        <Text
                          as="h3"
                          weight="medium"
                          size="control"
                          tone={
                            lane === "attention" && !!rows.length
                              ? "waiting"
                              : "bright"
                          }
                          wrap
                        >
                          {label}
                        </Text>
                        <Text size="meta" tone="muted">
                          {rows.length}
                        </Text>
                      </div>
                      {!rows.length && (
                        <Text size="meta" tone="muted" className="px-1" wrap>
                          {terms.length ? "No matches" : "No sessions"}
                        </Text>
                      )}
                      {rows.map((card) => {
                        const Icon =
                          card.source === "terminal" ? SquareTerminal : Bot;
                        return (
                          <Pressable
                            key={card.id}
                            wash="control"
                            className="flex w-full min-w-0 items-start gap-2 rounded-md bg-charcoal-card p-2 text-left"
                            disabled={blocked}
                            onClick={card.onOpen}
                          >
                            <Icon
                              aria-hidden
                              className="mt-0.5 size-4 shrink-0 text-cream-muted"
                            />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <Text size="control" weight="medium" full>
                                {card.title}
                              </Text>
                              <Text size="meta" tone="muted" full>
                                {card.agent}
                              </Text>
                              <Text size="caption" tone="muted" full>
                                {card.detail}
                              </Text>
                            </span>
                          </Pressable>
                        );
                      })}
                    </section>
                  );
                })}
              </div>
            )}
            {onMore && (
              <Button
                variant="quiet"
                className="self-start"
                disabled={busy}
                onClick={onMore}
              >
                More threads
              </Button>
            )}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
