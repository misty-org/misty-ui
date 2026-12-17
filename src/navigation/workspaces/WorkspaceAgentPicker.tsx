// Adapted from Orca's onboarding/AgentPickerButton and AgentSectionHeader.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, useState } from "react";
import { Check, SquareTerminal } from "lucide-react";
import { SearchField } from "../../controls/SearchField";
import { FieldError } from "../../controls/Field";
import { Pressable } from "../../controls/Pressable";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { WorkspaceAgentMark } from "./WorkspaceAgentMark";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";

interface LocalAgent<T extends string> {
  id: T;
  name: string;
  installed: boolean;
  version?: string | null;
  unavailable?: string;
  terminalOnly?: boolean;
}

export interface WorkspaceAgentPickerProps<T extends string> {
  agents: readonly LocalAgent<T>[];
  folder: string;
  loading?: boolean;
  discovering?: boolean;
  busy?: boolean;
  error?: string;
  onStart(engine: T): void;
  onManage(): void;
  onCancel(): void;
}

function AgentPickerButton<T extends string>({
  agent,
  selected,
  busy,
  onSelect,
}: {
  agent: LocalAgent<T>;
  selected: boolean;
  busy?: boolean;
  onSelect(): void;
}) {
  return (
    <Pressable
      data-cli-agent=""
      aria-pressed={selected}
      aria-label={agent.name}
      selected={selected}
      disabled={busy || !agent.installed || !!agent.unavailable}
      aria-description={agent.unavailable}
      onClick={onSelect}
      wash="control"
      className={
        "flex min-h-12 min-w-0 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) border px-(--ui-control-inset) py-1.5 text-left " +
        (selected
          ? "border-cream/60 bg-charcoal-hover"
          : "border-charcoal-border")
      }
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-md bg-charcoal-card">
        <WorkspaceAgentMark id={agent.id} name={agent.name} />
      </span>
      <span className="min-w-0 flex-1">
        <Text as="span" className="block wrap-anywhere font-medium">
          {agent.name}
        </Text>
        <Text as="span" tone="muted" size="meta" full className="block">
          {agent.unavailable ??
            (agent.terminalOnly
              ? "Terminal only"
              : agent.installed
                ? agent.version || "Installed"
                : "Not installed")}
        </Text>
      </span>
      <span
        aria-hidden
        className={
          "grid size-4 shrink-0 place-items-center rounded-full bg-cream text-charcoal-bg" +
          (selected ? "" : " invisible")
        }
      >
        <Check className="size-2.5" strokeWidth={3} />
      </span>
    </Pressable>
  );
}

// Port of Orca shared/agent-launch/picker/agent-launch-picker-search.ts.
// Match every word against the CLI identifier and the displayed name.
function filterAgentPickerEntries<T extends string>(
  entries: readonly LocalAgent<T>[],
  query: string,
) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter((entry) => {
    const haystack = [
      entry.id,
      entry.name,
      entry.id === "antigravity" ? "agy" : "",
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

export function WorkspaceAgentPicker<T extends string>({
  agents,
  folder,
  loading,
  discovering,
  busy,
  error,
  onManage,
  onStart,
  onCancel,
}: WorkspaceAgentPickerProps<T>) {
  const [choice, setChoice] = useState<T>();
  const [query, setQuery] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const filtered = filterAgentPickerEntries(agents, query);
  const installed = agents.filter(
    (agent) => agent.installed && !agent.unavailable,
  );
  const available = filtered.filter(
    (agent) => agent.installed && !agent.unavailable,
  );
  // New terminal-only detections must not silently become the launch target.
  const selected = choice
    ? available.find((agent) => agent.id === choice)
    : available.find((agent) => !agent.terminalOnly);
  function move(direction: number, target?: EventTarget) {
    const buttons = Array.from(
      grid.current?.querySelectorAll<HTMLButtonElement>(
        "[data-cli-agent]:enabled",
      ) ?? [],
    );
    const index = buttons.findIndex((button) => button === target);
    if (!buttons.length) return;
    buttons[
      index < 0
        ? direction > 0
          ? 0
          : buttons.length - 1
        : (index + direction + buttons.length) % buttons.length
    ]?.focus();
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent size="lg" layout="scroll">
        <DialogHeader>
          <DialogTitle>Start a local agent</DialogTitle>
          <DialogDescription>
            The CLI opens in a new terminal on this computer. It can read and
            edit files in this folder.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          <Text as="div" className="break-all font-mono" size="meta">
            {folder}
          </Text>
          {loading ? (
            <PaneLoading label="Find installed agents" />
          ) : (
            <>
              <SearchField
                aria-label="Find an agent"
                placeholder="Search agents by name or CLI"
                value={query}
                disabled={busy}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return;
                  if (
                    event.key === "ArrowDown" ||
                    event.key === "ArrowUp" ||
                    event.key === "Enter"
                  ) {
                    event.preventDefault();
                    move(event.key === "ArrowUp" ? -1 : 1);
                  }
                }}
              />
              <Text as="div" tone="muted" size="meta" role="status">
                {discovering
                  ? "Checking for other installed CLIs…"
                  : !filtered.length
                    ? "No matching agents."
                    : query.trim()
                      ? filtered.length + " of " + agents.length + " agents"
                      : installed.length
                        ? "Available on this computer · " + installed.length
                        : "Install a supported CLI to start an agent here."}
              </Text>
              <div
                ref={grid}
                className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2"
                onKeyDown={(event) => {
                  if (
                    [
                      "ArrowUp",
                      "ArrowLeft",
                      "ArrowDown",
                      "ArrowRight",
                    ].includes(event.key)
                  ) {
                    event.preventDefault();
                    move(
                      ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1,
                      event.target,
                    );
                  }
                }}
              >
                {filtered.map((agent) => (
                  <AgentPickerButton
                    key={agent.id}
                    agent={agent}
                    selected={selected?.id === agent.id}
                    busy={busy}
                    onSelect={() => setChoice(agent.id)}
                  />
                ))}
              </div>
            </>
          )}
          <div role="alert" hidden={!error}>
            <FieldError message={error} />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          {!loading && !discovering && !installed.length ? (
            <Button variant="primary" onClick={onManage}>
              Manage agents
            </Button>
          ) : (
            <Button
              variant="primary"
              shrink
              icon={SquareTerminal}
              disabled={!selected || busy || loading}
              onClick={() => selected && onStart(selected.id)}
            >
              <OverflowFadeText full>
                {selected ? "Start " + selected.name : "Start agent"}
              </OverflowFadeText>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
