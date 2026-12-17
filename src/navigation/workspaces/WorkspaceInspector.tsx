// Adapted from Orca's local-workspace-port-sections, local-port-row and
// LocalWorkspacePortsPanel. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState, type ReactNode } from "react";
import {
  Copy,
  ExternalLink,
  Network,
  PanelsTopLeft,
  RefreshCw,
  SquareTerminal,
  X,
} from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { RowTools } from "../../controls/RowTools";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "../../overlays/Sheet";
import { NavRow, NavRowLabel } from "../NavRow";
import {
  indexText,
  parseBotSearchQuery,
  matchIndexed,
} from "../workbench/sidebar_search";
import { useWorkspacePanelBounds } from "./use_workspace_panel_bounds";

export type InspectorTab = "ports" | "terminals" | "connections";
export interface InspectorTerminal {
  id: string;
  label: string;
  workspace?: { id: string; name: string };
  origins: readonly string[];
}
export interface WorkspaceInspectorProps {
  tab: InspectorTab;
  onTabChange(tab: InspectorTab): void;
  active?: string;
  terminals: readonly InspectorTerminal[];
  busy: boolean;
  error?: string;
  connections: ReactNode;
  onRefresh(): void;
  onReveal(id: string): void;
  onCopy(id: string, origin: string): void;
  onOpen(id: string, origin: string): void;
  previewAction?(id: string, origin: string): (() => void) | undefined;
  inline?: boolean;
  onClose(): void;
}
const groups = [
  ["active", "This workspace"],
  ["other", "Other workspaces"],
  ["unassigned", "Other terminals"],
] as const;
function getPortSection(
  terminal: InspectorTerminal,
  active: string | undefined,
) {
  if (!terminal.workspace) return "unassigned";
  return terminal.workspace.id === active ? "active" : "other";
}
const options = [
  { value: "ports", label: "Ports" },
  { value: "terminals", label: "Terminals" },
  { value: "connections", label: "Connections" },
] as const;

/** Terminal-reported loopback links only. Opening a link, copying it or focusing a shell is explicit. */
export function WorkspaceInspector(props: WorkspaceInspectorProps) {
  const [query, setQuery] = useState("");
  const bounds = useWorkspacePanelBounds(420, "right");
  const parsed = parseBotSearchQuery(query);
  const ports = props.tab === "ports";
  const entries = props.terminals
    .flatMap((terminal) =>
      (ports ? terminal.origins : [""]).map((origin) => ({ terminal, origin })),
    )
    .filter(
      ({ terminal, origin }) =>
        !parsed ||
        matchIndexed(
          indexText(
            [terminal.label, terminal.workspace?.name, origin]
              .filter(Boolean)
              .join(" "),
          ),
          parsed,
        ),
    );
  const body = (
    <>
      <div className="flex min-w-0 items-center gap-1 px-3 py-2">
        {props.inline ? (
          <Text as="h2" size="control" weight="medium" className="mr-auto">
            Workspace inspector
          </Text>
        ) : (
          <>
            <SheetTitle className="mr-auto">Workspace inspector</SheetTitle>
            <SheetDescription className="sr-only">
              Inspect this Space’s local terminal sessions and the computers
              available to you.
            </SheetDescription>
          </>
        )}
        {props.tab !== "connections" && (
          <IconButton
            label="Refresh inspector"
            disabled={props.busy}
            onClick={props.onRefresh}
          >
            <RefreshCw />
          </IconButton>
        )}
        {!props.inline && (
          <IconButton label="Close workspace inspector" onClick={props.onClose}>
            <X />
          </IconButton>
        )}
      </div>
      <div className="border-b border-charcoal-border px-2 pb-2">
        <ChoiceGroup<InspectorTab>
          fill
          track="tabs"
          label="Inspector view"
          value={props.tab}
          options={options}
          onChange={(tab) => {
            setQuery("");
            props.onTabChange(tab);
          }}
        />
      </div>
      <div className="misty-scrollbar-rounded flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3">
        {props.tab === "connections" ? (
          props.connections
        ) : (
          <>
              <SearchField
                aria-label="Search inspector"
                value={query}
                placeholder={
                  ports ? "Search links and terminals" : "Search terminals"
                }
                onChange={(event) => setQuery(event.target.value)}
              />
              {ports && (
                <Text size="meta" tone="muted" wrap>
                  Links reported by your local terminals. A server may have
                  stopped since reporting its address.
                </Text>
              )}
              {props.error && (
                <Text tone="danger" size="meta" wrap>
                  {props.error}
                </Text>
              )}
              {props.busy && !entries.length ? (
                <PaneLoading inline label="Checking terminals" />
              ) : null}
              {!props.busy && !entries.length && !props.error && (
                <Text size="meta" tone="muted" wrap>
                  {parsed
                    ? "No matches"
                    : ports
                      ? "No local ports reported."
                      : "No local terminals in this Space."}
                </Text>
              )}
              {groups.map(([id, title]) => {
                const rows = entries.filter(
                  ({ terminal }) =>
                    getPortSection(terminal, props.active) === id,
                );
                if (!rows.length) return null;
                return (
                  <section
                    key={id}
                    aria-label={title}
                    className="flex min-w-0 flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-1 pt-1">
                      <Text as="h3" tone="muted" size="meta" weight="medium">
                        {title}
                      </Text>
                      <Text size="meta" tone="muted">
                        {rows.length}
                      </Text>
                    </div>
                    {rows.map(({ terminal, origin }) => {
                      const preview = ports
                        ? props.previewAction?.(terminal.id, origin)
                        : undefined;
                      const label = [terminal.workspace?.name, terminal.label]
                        .filter(Boolean)
                        .join(", ");
                      return (
                        <div
                          key={JSON.stringify([terminal.id, origin])}
                          className="flex min-w-0 items-center gap-1"
                        >
                          <NavRow
                            className="min-w-0 flex-1"
                            tall={ports}
                            tone="page"
                            aria-label={"Reveal terminal " + label}
                            onClick={() => props.onReveal(terminal.id)}
                          >
                            {ports ? <Network /> : <SquareTerminal />}
                            <span className="flex min-w-0 flex-1 flex-col">
                              <NavRowLabel>{origin || label}</NavRowLabel>
                              {ports && (
                                <Text size="meta" tone="muted" full>
                                  {label}
                                </Text>
                              )}
                            </span>
                          </NavRow>
                          {ports && (
                            <RowTools reveal="always">
                              {preview && (
                                <IconButton
                                  label={"Preview " + origin + " in Misty"}
                                  onClick={preview}
                                >
                                  <PanelsTopLeft />
                                </IconButton>
                              )}
                              <IconButton
                                label={"Copy " + origin}
                                onClick={() =>
                                  props.onCopy(terminal.id, origin)
                                }
                              >
                                <Copy />
                              </IconButton>
                              <IconButton
                                label={"Open " + origin}
                                onClick={() =>
                                  props.onOpen(terminal.id, origin)
                                }
                              >
                                <ExternalLink />
                              </IconButton>
                            </RowTools>
                          )}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
          </>
        )}
      </div>
    </>
  );

  if (props.inline) {
    return <div className="flex min-h-0 min-w-0 flex-1 flex-col">{body}</div>;
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <SheetContent
        side="right"
        style={bounds}
        showCloseButton={false}
        className="flex w-full min-w-0 flex-col gap-0 p-0 sm:max-w-sm"
        onEscapeKeyDown={(event) => {
          if (query) {
            event.preventDefault();
            setQuery("");
          }
        }}
      >
        {body}
      </SheetContent>
    </Sheet>
  );
}
