import type * as React from "react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { Badge } from "../../display/Badge";
import { Card } from "../../display/Card";
import { Text, type TextTone } from "../../display/Text";
import { Progress } from "../../feedback/Progress";
import { Spinner } from "../../feedback/Spinner";
import { EmptyState } from "../../feedback/StateView";
import { Separator } from "../../layout/Separator";
import { pluginStatusIcon } from "../plugin_status/plugin_status_icons";
import {
  isPluginUiCallback,
  safePluginHref,
  safePluginImageSrc,
  validatePluginUiTree,
  type PluginUiElement,
  type PluginUiNode,
} from "./plugin_declarative_validate";
import { renderDeclarativeControl, type PluginUiEventHandler } from "./PluginDeclarativeControls";
import { renderDeclarativeData } from "./PluginDeclarativeData";

export interface PluginDeclarativeRendererProps {
  tree: unknown;
  onEvent: PluginUiEventHandler;
  onOpenExternal?: (href: string) => void;
  className?: string;
}

const GAP_CLASS: Record<string, string> = {
  none: "gap-0",
  xs: "gap-1",
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
};

const TEXT_TONE: Record<string, TextTone> = {
  neutral: "default",
  accent: "bright",
  success: "added",
  warning: "waiting",
  danger: "danger",
};

function renderNode(
  node: PluginUiNode,
  key: React.Key,
  onEvent: PluginUiEventHandler,
  onOpenExternal?: (href: string) => void,
): React.ReactNode {
  if (node === null || node === undefined || typeof node === "boolean") return null;
  if (typeof node === "string" || typeof node === "number") return String(node);

  const el = node as PluginUiElement;
  const p = el.props ?? {};
  const renderChildren = (nodes?: PluginUiNode[]) =>
    nodes?.map((child, idx) => renderNode(child, idx, onEvent, onOpenExternal));

  const control = renderDeclarativeControl(el, key, onEvent, renderChildren);
  if (control !== undefined) return control;

  const data = renderDeclarativeData(el, key, onEvent, renderChildren);
  if (data !== undefined) return data;

  const gap = GAP_CLASS[String(p.gap ?? "sm")] ?? "gap-2";

  switch (el.type) {
    case "Stack":
      return (
        <div key={key} className={cn("flex flex-col", gap)}>
          {renderChildren(el.children)}
        </div>
      );
    case "Row":
      return (
        <div key={key} className={cn("flex flex-row items-center", gap, p.wrap ? "flex-wrap" : "")}>
          {renderChildren(el.children)}
        </div>
      );
    case "Box":
      return (
        <div
          key={key}
          className={cn(
            "flex",
            p.direction === "row" ? "flex-row" : "flex-col",
            gap,
            p.border ? "border border-charcoal-border rounded-lg" : "",
            p.padding ? "p-3" : "",
          )}
        >
          {renderChildren(el.children)}
        </div>
      );
    case "Grid":
      return (
        <div
          key={key}
          className={cn("grid", gap)}
          style={{
            gridTemplateColumns:
              typeof p.columns === "number"
                ? `repeat(${Math.max(1, Math.min(12, p.columns))}, minmax(0, 1fr))`
                : "repeat(auto-fill, minmax(12rem, 1fr))",
          }}
        >
          {renderChildren(el.children)}
        </div>
      );
    case "Toolbar":
      return (
        <div
          key={key}
          role="toolbar"
          aria-label={typeof p.label === "string" ? p.label : "Toolbar"}
          className={cn("flex flex-wrap items-center", gap)}
        >
          {renderChildren(el.children)}
        </div>
      );
    case "Text":
      return (
        <Text
          key={key}
          size={p.size === "xs" || p.size === "sm" ? "meta" : "body"}
          tone={p.muted ? "muted" : (TEXT_TONE[String(p.tone ?? "neutral")] ?? "default")}
          weight={p.weight === "bold" || p.weight === "semibold" ? "semibold" : "regular"}
          wrap={!p.truncate}
        >
          {renderChildren(el.children)}
        </Text>
      );
    case "Heading": {
      const level = p.level === 1 ? "h1" : p.level === 3 ? "h3" : "h2";
      return (
        <Text key={key} as={level} size={level === "h1" ? "title" : "body"} weight="semibold" tone="bright">
          {renderChildren(el.children)}
        </Text>
      );
    }
    case "Badge":
      return (
        <Badge key={key} variant="outline">
          {renderChildren(el.children)}
        </Badge>
      );
    case "Card":
      return (
        <Card key={key} className="flex flex-col gap-2 p-3">
          {typeof p.title === "string" && (
            <Text size="body" weight="semibold" tone="bright">{p.title}</Text>
          )}
          {typeof p.description === "string" && (
            <Text size="meta" tone="muted" wrap>{p.description}</Text>
          )}
          {renderChildren(el.children)}
        </Card>
      );
    case "Callout":
      return (
        <div key={key} role="note" className="rounded-lg border border-charcoal-border bg-charcoal-card p-3">
          {typeof p.title === "string" && (
            <Text size="body" weight="semibold">{p.title}</Text>
          )}
          <div className="mt-1">{renderChildren(el.children)}</div>
        </div>
      );
    case "Separator":
      return (
        <Separator
          key={key}
          orientation={p.orientation === "vertical" ? "vertical" : "horizontal"}
        />
      );
    case "Progress":
      return (
        <div key={key} className="flex flex-col gap-1">
          {typeof p.label === "string" && !p.labelHidden && <Text size="caption" tone="muted">{p.label}</Text>}
          <Progress value={typeof p.value === "number" ? p.value : 0} />
        </div>
      );
    case "Spinner":
      return (
        <div key={key} className="inline-flex items-center gap-2">
          <Spinner />
          {typeof p.label === "string" && !p.labelHidden && <Text size="meta" tone="muted">{p.label}</Text>}
        </div>
      );
    case "Skeleton": {
      const lines = typeof p.lines === "number" ? Math.max(1, Math.min(10, p.lines)) : 2;
      return (
        <div key={key} aria-label={typeof p.label === "string" ? p.label : "Loading"} className="flex flex-col gap-1.5">
          {Array.from({ length: lines }, (_, idx) => (
            <div key={idx} className="h-3 w-full animate-pulse rounded bg-cream/10" />
          ))}
        </div>
      );
    }
    case "EmptyState":
      return (
        <EmptyState
          key={key}
          title={typeof p.title === "string" ? p.title : "Nothing to show"}
          line={typeof p.description === "string" ? p.description : undefined}
        />
      );
    case "RelativeTime": {
      const at = typeof p.at === "string" || typeof p.at === "number" ? new Date(p.at) : null;
      const text = at && !Number.isNaN(at.getTime()) ? at.toLocaleString() : "";
      return (
        <Text key={key} size="caption" tone={p.muted ? "muted" : "default"}>
          {text}
        </Text>
      );
    }
    case "Link": {
      const href = safePluginHref(p.href);
      return (
        <Button
          key={key}
          variant="quiet"
          size="sm"
          onClick={() => {
            if (isPluginUiCallback(p.onPress)) onEvent(p.onPress.$callback, []);
            else if (href && onOpenExternal) onOpenExternal(href);
          }}
        >
          {renderChildren(el.children)}
        </Button>
      );
    }
    case "Code":
      return p.block ? (
        <pre key={key} className="overflow-x-auto rounded-lg bg-charcoal-card p-2.5 font-mono text-meta text-cream">
          {renderChildren(el.children)}
        </pre>
      ) : (
        <code key={key} className="rounded bg-charcoal-card px-1 py-0.5 font-mono text-meta text-cream">
          {renderChildren(el.children)}
        </code>
      );
    case "Image": {
      const src = safePluginImageSrc(p.src);
      if (!src) return null;
      return (
        <img
          key={key}
          src={src}
          alt={typeof p.alt === "string" ? p.alt : ""}
          className={cn("max-w-full", p.rounded ? "rounded-lg" : "")}
        />
      );
    }
    case "List":
      return (
        <ul key={key} aria-label={typeof p.label === "string" ? p.label : "List"} className="flex flex-col gap-1">
          {renderChildren(el.children)}
        </ul>
      );
    case "ListItem": {
      const Icon = typeof p.icon === "string" ? pluginStatusIcon(p.icon) : undefined;
      return (
        <li key={key}>
          <Button
            variant={p.current ? undefined : "quiet"}
            disabled={Boolean(p.disabled)}
            className="w-full justify-start"
            onClick={() => {
              if (isPluginUiCallback(p.onPress)) onEvent(p.onPress.$callback, []);
            }}
          >
            {Icon && <Icon aria-hidden className="size-4" />}
            <span className="flex flex-col text-left">
              {typeof p.title === "string" && <span>{p.title}</span>}
              {typeof p.description === "string" && (
                <Text size="caption" tone="muted">{p.description}</Text>
              )}
            </span>
          </Button>
        </li>
      );
    }
    default:
      return null;
  }
}

export function PluginDeclarativeRenderer({
  tree,
  onEvent,
  onOpenExternal,
  className,
}: PluginDeclarativeRendererProps) {
  const checked = validatePluginUiTree(tree);
  if (!checked.ok) {
    return (
      <div role="alert" className={cn("p-3 text-meta text-danger", className)}>
        {checked.error}
      </div>
    );
  }
  return (
    <div className={cn("flex flex-col gap-2 p-3", className)}>
      {renderNode(checked.tree, "root", onEvent, onOpenExternal)}
    </div>
  );
}
