// Adapted from Orca's PluginStatusBarItems. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { CircleDashed } from "lucide-react";
import { useState } from "react";
import { Button } from "../../controls/Button";
import { Text, type TextTone } from "../../display/Text";
import { SidewaysScroll } from "../../layout/SidewaysScroll";
import { Tooltip } from "../../overlays/Tooltip";
import { pluginStatusIcon, type PluginStatusIcon } from "./plugin_status_icons";

export type { PluginStatusIcon } from "./plugin_status_icons";

const tones = {
  neutral: "muted",
  accent: "bright",
  success: "added",
  warning: "waiting",
  danger: "danger",
} as const satisfies Record<string, TextTone>;

export type PluginStatusBarItem = {
  id: string;
  alignment?: "left" | "right";
  text?: string;
  tooltip?: string;
  icon?: PluginStatusIcon;
  tone?: keyof typeof tones;
  visible?: boolean;
  command?: string;
  disabledReason?: string;
};

export type PluginStatusContribution = {
  id: string;
  name: string;
  enabled?: boolean;
  items: readonly PluginStatusBarItem[];
};

export type PluginStatusBarItemsProps = {
  /** Only this edge is drawn. Items without a preference go on the right. */
  alignment?: "left" | "right";
  /** Declarative data only. Replace a contribution to change the displayed state. */
  contributions: readonly PluginStatusContribution[];
  /** Host-owned command table. Missing commands remain visible but disabled. */
  commands?: ReadonlyMap<string, () => void | Promise<void>>;
};

function safeId(value: string) {
  return (
    typeof value === "string" &&
    value.length <= 64 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    value !== "prototype" &&
    value !== "constructor"
  );
}

// Preserve ZWJ and ZWNJ in languages and emoji that require them.
function displayText(value: unknown, limit: number) {
  if (typeof value !== "string") return "";
  return value
    .slice(0, limit)
    .replace(/\s+/gu, " ")
    .replace(/(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu, "")
    .trim();
}

function Item({
  item,
  name,
  commands,
}: {
  item: PluginStatusBarItem;
  name: string;
  commands: PluginStatusBarItemsProps["commands"];
}) {
  const [failed, setFailed] = useState(false);
  const text = displayText(item.text, 64);
  const icon = typeof item.icon === "string" && item.icon ? item.icon : undefined;
  const Icon = icon ? (pluginStatusIcon(icon.slice(0, 64)) ?? CircleDashed) : null;
  if (!text && !Icon) return null;
  const tone = item.tone && Object.hasOwn(tones, item.tone) ? item.tone : "neutral";
  const command =
    typeof item.command === "string" &&
    item.command.length <= 256 &&
    /^[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*$/.test(item.command)
      ? commands?.get(item.command)
      : undefined;
  const interactive = item.command !== undefined;
  const unavailable =
    displayText(item.disabledReason, 256) || (interactive && !command ? "Command unavailable" : "");
  const tooltip = [displayText(item.tooltip, 256) || name, unavailable, failed && "Command failed"]
    .filter(Boolean)
    .join(". ");
  const content = (
    <Text
      bare
      size="caption"
      tone={tones[tone]}
      className="inline-flex items-center gap-1 whitespace-nowrap"
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {text}
    </Text>
  );
  return (
    <Tooltip content={tooltip} side="top">
      {interactive ? (
        <Button
          variant="quiet"
          size="sm"
          data-tone={tone}
          aria-label={text ? `${text}, ${tooltip}` : tooltip}
          aria-disabled={unavailable ? true : undefined}
          onClick={async () => {
            if (unavailable || !command) return;
            setFailed(false);
            try {
              await command();
            } catch {
              setFailed(true);
            }
          }}
        >
          {content}
        </Button>
      ) : (
        <span
          role="img"
          aria-label={text ? `${text}, ${tooltip}` : tooltip}
          data-tone={tone}
          className="inline-flex px-1"
        >
          {content}
        </span>
      )}
    </Tooltip>
  );
}

/**
 * Live status items from enabled plugins. Each plugin can contribute eight items
 * across the two edges. Names, icons and tooltips are plain display data. Only
 * commands in the host's table can run.
 */
export function PluginStatusBarItems({
  alignment = "right",
  contributions,
  commands,
}: PluginStatusBarItemsProps) {
  const plugins = new Set<string>();
  const segments = contributions.flatMap((plugin) => {
    if (
      !plugin ||
      plugin.enabled === false ||
      !safeId(plugin.id) ||
      plugins.has(plugin.id) ||
      !Array.isArray(plugin.items)
    )
      return [];
    plugins.add(plugin.id);
    const name = displayText(plugin.name, 256) || plugin.id;
    const ids = new Set<string>();
    return plugin.items.slice(0, 8).flatMap((item: PluginStatusBarItem) => {
      if (!item || !safeId(item.id) || ids.has(item.id)) return [];
      ids.add(item.id);
      if (item.visible === false || (item.alignment ?? "right") !== alignment) return [];
      if (!displayText(item.text, 64) && !(typeof item.icon === "string" && item.icon)) return [];
      return [<Item key={`${plugin.id}/${item.id}`} item={item} name={name} commands={commands} />];
    });
  });
  if (!segments.length) return null;
  return (
    <SidewaysScroll
      data-plugin-status-bar-group={alignment}
      className="max-w-[min(35vw,24rem)] shrink-[999] self-stretch"
      onWheel={(event) => {
        if (event.currentTarget.scrollWidth > event.currentTarget.clientWidth)
          event.stopPropagation();
      }}
    >
      <div className="flex w-max items-center gap-1 px-1">{segments}</div>
    </SidewaysScroll>
  );
}
