// Adapted from Orca PluginCatalogLayout, PluginListToolbar and PluginCard.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { ThemeArt, type PluginArtPalette } from "./PluginCardArt";
import {
  PluginSettingsSection,
  type PluginSettingField,
} from "./PluginSettingsSection";
export type { PluginSettingField };
import { useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  FilePlus2,
  FolderOpen,
  Puzzle,
  RefreshCw,
  Globe,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { SearchField } from "../../controls/SearchField";
import { FileInput } from "../../controls/FileInput";
import { OptionSelect } from "../../controls/OptionSelect";
import { Pressable } from "../../controls/Pressable";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";

export type PluginCardEntry = {
  id: string;
  name: string;
  version: string;
  source: string;
  description?: string;
  enabled?: boolean;
  update?: boolean;
  tags: readonly string[];
  preview?: readonly PluginArtPalette[];
  actionLabel?: string;
  statusLabel?: string;
};
export type PluginCatalogFilter = "all" | "installed" | "available" | "updates";
export interface PluginCatalogProps {
  entries: readonly PluginCardEntry[];
  busy?: boolean;
  error?: string;
  filter?: PluginCatalogFilter;
  defaultFilter?: PluginCatalogFilter;
  onFilterChange?: (next: PluginCatalogFilter) => void;
  hideHeader?: boolean;
  hideFilterBar?: boolean;
  onRefresh: () => void;
  onBrowse?: () => void;
  catalogBusy?: boolean;
  onImport: (file: File) => void;
  onImportFolder?: (files: File[]) => void;
  onOpen: (id: string) => void;
}

function PluginCard({
  entry,
  onOpen,
}: {
  entry: PluginCardEntry;
  onOpen: () => void;
}) {
  const installed = entry.enabled !== undefined;
  return (
    <li className="min-w-0">
      <Pressable
        wash="card"
        onClick={onOpen}
        aria-label={`${entry.name}, ${entry.source}`}
        className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-charcoal-border bg-charcoal-card text-left"
      >
        <span className="relative flex h-24 w-full items-center justify-center border-b border-charcoal-border bg-row-hover">
          {entry.preview?.length ? (
            <ThemeArt palettes={entry.preview} />
          ) : (
            <Puzzle aria-hidden className="size-9 text-cream-muted" />
          )}
          {installed && (
            <Badge variant="outline" className="absolute top-2 left-2">
              {entry.enabled ? <Check aria-hidden /> : <Unplug aria-hidden />}
              {entry.statusLabel ?? (entry.enabled ? "Installed" : "Disabled")}
            </Badge>
          )}
        </span>
        <span className="flex w-full min-w-0 flex-1 flex-col gap-1 px-3.5 pt-3 pb-3">
          <Text size="body" tone="bright" weight="semibold">
            {entry.name}
          </Text>
          <Text size="caption" tone="muted">
            {entry.source} · {entry.version}
          </Text>
          <Text size="meta" wrap className="mb-3 line-clamp-2 break-words">
            {entry.description}
          </Text>
          <span className="mt-auto flex flex-wrap items-center gap-1">
            {entry.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
            <Text size="meta" weight="medium" tone="bright" className="ml-auto">
              {entry.actionLabel ?? (entry.update ? "Review update" : installed ? "Manage" : "Review")}
            </Text>
          </span>
        </span>
      </Pressable>
    </li>
  );
}

/** The Workbench catalog keeps filters and search when a review closes. */
export function PluginCatalog({
  entries,
  busy,
  error,
  filter: controlledFilter,
  defaultFilter,
  onFilterChange,
  hideHeader = false,
  hideFilterBar = false,
  onRefresh,
  onBrowse,
  catalogBusy,
  onImport,
  onImportFolder,
  onOpen,
}: PluginCatalogProps) {
  const [internalFilter, setInternalFilter] = useState<PluginCatalogFilter>(defaultFilter ?? "all");
  const filter = controlledFilter ?? internalFilter;
  const setFilter = (next: PluginCatalogFilter) => {
    if (controlledFilter === undefined) setInternalFilter(next);
    onFilterChange?.(next);
  };
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const installedCount = entries.filter(
    (entry) => entry.enabled !== undefined,
  ).length;
  const updateCount = entries.filter((entry) => entry.update).length;
  const selected = filter === "updates" && !updateCount ? "all" : filter;
  const visible = entries.filter((entry) => {
    if (source && entry.source !== source) return false;
    if (selected === "installed" && entry.enabled === undefined) return false;
    if (selected === "available" && entry.enabled !== undefined) return false;
    if (selected === "updates" && !entry.update) return false;
    const haystack = [
      entry.name,
      entry.id,
      entry.description,
      entry.source,
      ...entry.tags,
    ]
      .join(" ")
      .toLowerCase();
    return search
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((term) => haystack.includes(term));
  });
  return (
    <section
      aria-label="Plugins"
      className="@container/plugin-list mx-auto flex w-full max-w-6xl flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        {!hideHeader && (
          <Text
            as="h1"
            size="title"
            weight="semibold"
            tone="bright"
            className="mr-auto"
          >
            Plugins
          </Text>
        )}
        {onBrowse && (
          <Button
            disabled={busy}
            className={hideHeader ? "ml-auto" : undefined}
            onClick={onBrowse}
          >
            <Globe aria-hidden />
            Browse catalog
          </Button>
        )}
        <FileInput
          aria-label="Plugin manifest"
          ref={picker}
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onImport(file);
          }}
        />
        <Button disabled={busy} onClick={() => picker.current?.click()}>
          <FilePlus2 aria-hidden />
          Import manifest
        </Button>
        {onImportFolder && (
          <>
            <FileInput
              aria-label="Plugin folder"
              multiple
              ref={(node) => {
                if (node) node.setAttribute("webkitdirectory", "");
                folder.current = node;
              }}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (files.length) onImportFolder(files);
              }}
            />
            <Button disabled={busy} onClick={() => folder.current?.click()}>
              <FolderOpen aria-hidden />
              Import folder
            </Button>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!hideFilterBar && (
          <ChoiceGroup<PluginCatalogFilter>
            label="Plugin filter"
            value={selected}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "installed", label: `Installed ${installedCount}` },
              { value: "available", label: "Not installed" },
              ...(updateCount
                ? [{ value: "updates" as const, label: `Updates ${updateCount}` }]
                : []),
            ]}
          />
        )}
        <SearchField
          containerClassName="min-w-40 grow"
          value={search}
          aria-label="Search plugins"
          placeholder="Search plugins"
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch("")}
        />
        <OptionSelect
          aria-label="Plugin source"
          className="w-36"
          value={source}
          onValueChange={setSource}
          options={[
            { value: "", label: "All sources" },
            ...Array.from(
              new Set(entries.map((entry) => entry.source)),
              (value) => ({ value, label: value }),
            ),
          ]}
        />
        <IconButton label="Refresh plugins" onClick={onRefresh} disabled={busy}>
          <RefreshCw aria-hidden className={busy ? "animate-spin" : ""} />
        </IconButton>
      </div>
      {error && (
        <div role="alert" className="break-words text-meta text-danger">
          {error}
        </div>
      )}
      {catalogBusy && (
        <div
          role="status"
          className="flex items-center gap-2 text-meta text-cream-muted"
        >
          <RefreshCw aria-hidden className="size-4 animate-spin" />
          Loading and verifying catalog files…
        </div>
      )}
      {visible.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3">
          {visible.map((entry) => (
            <PluginCard
              key={entry.id}
              entry={entry}
              onOpen={() => onOpen(entry.id)}
            />
          ))}
        </ul>
      ) : (
        <Text size="meta" tone="muted">
          {busy ? "Loading plugins…" : "No matching plugins"}
        </Text>
      )}
    </section>
  );
}

export interface PluginReviewProps {
  entry: PluginCardEntry;
  profile: string;
  pin?: { commit: string; contentHash: string };
  onReviewUpdate?: () => void;
  permissions: readonly string[];
  contributions: readonly { label: string; detail?: string }[];
  warnings: readonly string[];
  blocked: readonly string[];
  installedVersion?: string;
  previousVersion?: string;
  error?: string;
  busy?: boolean;
  onClose: () => void;
  onInstall?: () => void;
  onToggle?: () => void;
  onRemove?: () => Promise<void>;
  onRollback?: () => void;
  servers?: {
    items: readonly { name: string; details: string; local: boolean }[];
    hint?: string;
    onCheck?: () => void;
    onAdd?: (name: string, engine: string) => void;
    choices?: (
      name: string,
    ) => readonly { id: string; label: string; reason?: string }[];
    notice?: string;
  };
  palettes?: readonly {
    title: string;
    type: string;
    active: boolean;
    onChoose?: () => void;
  }[];
  settings?: readonly PluginSettingField[];
  installLabel?: string;
  removeLabel?: string;
  accessNote?: string;
}

function ServerReview({
  servers,
  busy,
}: {
  servers: NonNullable<PluginReviewProps["servers"]>;
  busy: boolean;
}) {
  const [selected, select] = useState<{ name: string; id: string }>();
  return (
    <section aria-label="MCP servers" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text as="h2" size="body" weight="semibold">
          MCP servers
        </Text>
        {servers.onCheck && (
          <Button
            disabled={busy}
            onClick={() => {
              select(undefined);
              servers.onCheck?.();
            }}
          >
            {servers.choices ? "Refresh CLIs" : "Check local CLIs"}
          </Button>
        )}
      </div>
      <Text size="meta" tone="muted" wrap>
        Installing this plugin leaves your CLIs unchanged. {servers.hint}
      </Text>
      {servers.items.map(({ name, details, local }) => {
        const choices = servers.choices?.(name);
        const target =
          selected?.name === name &&
          choices?.find((row) => row.id === selected.id && !row.reason);
        return (
          <div key={name} className="flex min-w-0 flex-col gap-2">
            <Text size="body" weight="medium" wrap className="break-all">
              {name}
            </Text>
            <pre
              dir="ltr"
              className="select-text whitespace-pre-wrap break-all rounded-lg bg-charcoal-hover p-3 text-meta"
            >
              {details}
            </pre>
            {choices?.length === 0 && (
              <Text tone="muted" size="meta">
                No supported CLI found.
              </Text>
            )}
            {choices && !target && (
              <div className="flex flex-wrap gap-2">
                {choices.map(({ id, label, reason }) => (
                  <Button
                    key={id}
                    disabled={busy || !!reason || !servers.onAdd}
                    onClick={() => select({ name, id })}
                  >
                    {reason ? label + " · " + reason : "Review for " + label}
                  </Button>
                ))}
              </div>
            )}
            {target && (
              <div className="flex flex-col gap-2">
                <Text size="meta" tone="waiting" wrap>
                  {local
                    ? "This CLI can run the command above with your local permissions."
                    : "This CLI can send tool inputs to the address above."}{" "}
                  This changes your user configuration across Spaces and outside
                  Misty. Removing this plugin leaves the server in the CLI. Only
                  add servers you trust.
                </Text>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => select(undefined)}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    disabled={busy || !servers.onAdd}
                    onClick={() => {
                      select(undefined);
                      servers.onAdd?.(name, target.id);
                    }}
                  >
                    Add {name} to {target.label}
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {servers.notice && (
        <div role="status">
          <Text size="meta" wrap>
            {servers.notice}
          </Text>
        </div>
      )}
    </section>
  );
}

/** Review one pinned release. Updates require the same explicit action as installs. */
export function PluginReview({
  entry,
  profile,
  pin,
  onReviewUpdate,
  permissions,
  contributions,
  warnings,
  blocked,
  installedVersion,
  previousVersion,
  error,
  busy,
  onClose,
  onInstall,
  onToggle,
  onRemove,
  onRollback,
  palettes,
  servers,
  settings,
  installLabel,
  removeLabel,
  accessNote,
}: PluginReviewProps) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section
      aria-label="Plugin details"
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="quiet" onClick={onClose} disabled={busy}>
          <ChevronLeft aria-hidden />
          Plugins
        </Button>
        <div className="flex-1" />
        {onRemove && (
          <Button
            variant="danger"
            onClick={() => setConfirm(true)}
            disabled={busy}
          >
            {removeLabel ?? "Remove"}
          </Button>
        )}
        {onToggle && (
          <Button onClick={onToggle} disabled={busy || !!blocked.length}>
            {entry.enabled ? "Disable" : "Enable"}
          </Button>
        )}
        {onReviewUpdate && (
          <Button
            variant="primary"
            disabled={busy || !!blocked.length}
            onClick={onReviewUpdate}
          >
            Review update
          </Button>
        )}
        {onInstall && (
          <Button
            variant="primary"
            onClick={onInstall}
            disabled={busy || !!blocked.length}
          >
            {installLabel ?? (installedVersion ? "Update" : "Install")}
          </Button>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <Puzzle aria-hidden className="size-8 shrink-0 text-cream-muted" />
        <div className="min-w-0">
          <Text as="h1" size="title" weight="semibold" tone="bright">
            {entry.name}
          </Text>
          <Text as="p" size="meta" tone="muted" wrap>
            {entry.source} ·{" "}
            {installedVersion && onInstall ? `${installedVersion} → ` : ""}
            {entry.version} · {profile}
          </Text>
        </div>
      </div>
      {pin && (
        <Text size="meta" tone="muted" wrap className="select-text break-all">
          stablyai/orca-plugins · {pin.commit.slice(0, 12)} · SHA-256{" "}
          {pin.contentHash}
        </Text>
      )}
      <Text as="p" size="body" wrap className="break-words">
        {entry.description}
      </Text>
      <Text as="h2" size="body" weight="semibold">
        Access
      </Text>
      <div className="flex flex-wrap items-center gap-2">
        {permissions.length ? (
          permissions.map((p) => (
            <Badge key={p} tone="amber">
              {p}
            </Badge>
          ))
        ) : (
          <>
            <ShieldCheck aria-hidden className="size-4" />
            <Text size="meta">No additional permissions requested</Text>
          </>
        )}
      </div>
      <Text size="meta" tone="muted" wrap>
        {accessNote ??
          "Changes apply to this Space on this device. Misty reads the manifest and declared themes, editor languages and file templates."}
      </Text>
      {!!(blocked.length || warnings.length || error) && (
        <div role="alert" className="space-y-1 break-words text-meta">
          {warnings.map((w) => (
            <p key={w} className="text-tone-amber">
              {w}
            </p>
          ))}
          {[...blocked, error].filter(Boolean).map((w) => (
            <p key={w} className="text-danger">
              {w}
            </p>
          ))}
        </div>
      )}
      {!!palettes?.length && (
        <>
          <Text as="h2" size="body" weight="semibold">
            Appearance
          </Text>
          {palettes.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <Text size="meta" className="min-w-0 flex-1">
                {p.title} · {p.type}
              </Text>
              {p.onChoose && (
                <Button
                  disabled={busy || !!blocked.length}
                  onClick={p.onChoose}
                >
                  {p.active ? "Use default" : "Apply theme"}
                </Button>
              )}
            </div>
          ))}
        </>
      )}
      {!!settings?.length && (
        <PluginSettingsSection settings={settings} busy={!!busy || !!blocked.length} />
      )}
      {!!servers?.items.length && (
        <ServerReview servers={servers} busy={!!busy || !!blocked.length} />
      )}
      {!!contributions.length && (
        <Text as="h2" size="body" weight="semibold">
          Contributions
        </Text>
      )}
      <ul className="divide-y divide-charcoal-border">
        {contributions.map((item, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
            <Text size="meta" wrap>
              {item.label}
            </Text>
            {item.detail && (
              <Text size="meta" tone="muted" wrap className="break-all">
                {item.detail}
              </Text>
            )}
          </li>
        ))}
      </ul>
      {previousVersion && onRollback && (
        <div>
          <Button disabled={busy} onClick={onRollback}>
            Restore version {previousVersion}
          </Button>
        </div>
      )}
      <ConfirmDeleteDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`${removeLabel ?? "Remove"} “${entry.name}”?`}
        what="This removes the plugin and its saved versions from this Space on this device."
        confirmLabel={removeLabel ?? "Remove"}
        onConfirm={onRemove}
      />
    </section>
  );
}
