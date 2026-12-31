// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "../src/classNames";
import { Button } from "../src/controls/Button";
import { IconButton } from "../src/controls/IconButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../src/overlays/DropdownMenu";
import { OfficeGlyph } from "./OfficeIcons";

export type OfficeToolbarItem =
  | {
      kind?: "button";
      id: string;
      label: string;
      icon?: string;
      text?: string;
      active?: boolean;
      disabled?: boolean;
      shortcut?: string;
      onClick: () => void;
    }
  | {
      kind: "custom";
      id: string;
      label: string;
      /** Rendered inline in the toolbar. */
      render: () => React.ReactNode;
      /** Optional fallback action when folded into the overflow menu. */
      onOverflowSelect?: () => void;
    };

export interface OfficeToolbarGroup {
  id: string;
  label: string;
  /** Lower priority groups fold into the `⋯` overflow menu first when space is tight. */
  priority?: number;
  /** Contextual visibility: group only renders when true (default true). */
  when?: boolean;
  /** Visually marks contextual groups (e.g. Table, Image, Chart, Shape). */
  contextual?: boolean;
  items: readonly OfficeToolbarItem[];
}

export interface OfficeToolbarProps {
  groups: readonly OfficeToolbarGroup[];
  className?: string;
  trailing?: React.ReactNode;
}

export function OfficeToolbar({ groups, className, trailing }: OfficeToolbarProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const [foldedIds, setFoldedIds] = React.useState<ReadonlySet<string>>(() => new Set());

  const activeGroups = React.useMemo(
    () => groups.filter((g) => g.when !== false && g.items.length > 0),
    [groups],
  );

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure || typeof ResizeObserver === "undefined") return;

    const recompute = () => {
      const available = container.clientWidth - 44; // reserve room for ⋯ button + padding
      if (available <= 0) return;

      const widths = new Map<string, number>();
      let total = 0;
      for (const el of Array.from(measure.children) as HTMLElement[]) {
        const id = el.dataset.groupId;
        if (!id) continue;
        const w = el.offsetWidth + 10;
        widths.set(id, w);
        total += w;
      }

      if (total <= available) {
        setFoldedIds((prev) => (prev.size === 0 ? prev : new Set()));
        return;
      }

      const foldOrder = [...activeGroups].sort(
        (a, b) => (a.priority ?? 50) - (b.priority ?? 50),
      );
      const next = new Set<string>();
      for (const g of foldOrder) {
        if (total <= available) break;
        next.add(g.id);
        total -= widths.get(g.id) ?? 0;
      }

      setFoldedIds((prev) => {
        if (prev.size === next.size && [...prev].every((id) => next.has(id))) return prev;
        return next;
      });
    };

    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeGroups]);

  const visibleGroups = activeGroups.filter((g) => !foldedIds.has(g.id));
  const overflowGroups = activeGroups.filter((g) => foldedIds.has(g.id));

  const renderItem = (item: OfficeToolbarItem) => {
    if (item.kind === "custom") {
      return <React.Fragment key={item.id}>{item.render()}</React.Fragment>;
    }
    const tooltip = item.shortcut ? `${item.label} (${item.shortcut})` : item.label;
    if (item.text) {
      return (
        <Button
          key={item.id}
          type="button"
          variant="quiet"
          size="sm"
          disabled={item.disabled}
          aria-pressed={item.active}
          title={tooltip}
          onClick={item.onClick}
          className={cn(
            "h-7 gap-1.5 px-2 text-caption",
            item.active && "bg-control-active text-cream-bright",
          )}
        >
          {item.icon ? <OfficeGlyph name={item.icon} size={15} /> : null}
          <span>{item.text}</span>
        </Button>
      );
    }
    return (
      <IconButton
        key={item.id}
        label={tooltip}
        tooltipSide="bottom"
        disabled={item.disabled}
        aria-pressed={item.active}
        onClick={item.onClick}
        className={cn(
          "size-7 rounded-(--ui-control-radius) text-cream hover:text-cream-bright",
          item.active && "bg-control-active text-cream-bright",
        )}
      >
        <OfficeGlyph name={item.icon ?? "more"} size={16} />
      </IconButton>
    );
  };

  return (
    <div
      ref={containerRef}
      role="toolbar"
      aria-label="Formatting toolbar"
      data-slot="office-toolbar"
      className={cn(
        "relative flex h-10 shrink-0 items-center gap-1.5 overflow-hidden border-b border-charcoal-border bg-charcoal-bg px-2 text-cream select-none",
        className,
      )}
    >
      {/* Hidden measurement clone so groups fold deterministically without flickering */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="pointer-events-none invisible fixed -top-[9999px] left-0 flex items-center gap-1.5"
      >
        {activeGroups.map((g) => (
          <div key={g.id} data-group-id={g.id} className="flex shrink-0 items-center gap-0.5">
            {g.items.map(renderItem)}
          </div>
        ))}
      </div>

      {visibleGroups.map((group, idx) => (
        <React.Fragment key={group.id}>
          {idx > 0 ? <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-charcoal-border" /> : null}
          <div
            role="group"
            aria-label={group.label}
            className={cn(
              "flex shrink-0 items-center gap-0.5",
              group.contextual && "rounded-(--ui-control-radius) bg-charcoal-card px-1 py-0.5",
            )}
          >
            {group.items.map(renderItem)}
          </div>
        </React.Fragment>
      ))}

      {overflowGroups.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label="More tools" tooltipSide="bottom" className="ml-0.5 size-7 shrink-0">
              <MoreHorizontal size={16} strokeWidth={1.75} />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[70vh] min-w-[220px] overflow-y-auto">
            {overflowGroups.map((group, gi) => (
              <React.Fragment key={group.id}>
                {gi > 0 ? <DropdownMenuSeparator /> : null}
                <div className="px-2 py-1 text-micro font-medium text-cream-muted">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  if (item.kind === "custom") {
                    return item.onOverflowSelect ? (
                      <DropdownMenuItem key={item.id} onSelect={item.onOverflowSelect}>
                        {item.label}
                      </DropdownMenuItem>
                    ) : (
                      <div key={item.id} className="px-2 py-1">
                        {item.render()}
                      </div>
                    );
                  }
                  return (
                    <DropdownMenuItem
                      key={item.id}
                      disabled={item.disabled}
                      onSelect={item.onClick}
                      className={cn("gap-2", item.active && "bg-control-active text-cream-bright")}
                    >
                      {item.icon ? <OfficeGlyph name={item.icon} size={14} className="text-cream-muted" /> : null}
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.shortcut ? (
                        <span className="ml-4 font-mono text-micro text-cream-muted">{item.shortcut}</span>
                      ) : null}
                    </DropdownMenuItem>
                  );
                })}
              </React.Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {trailing ? <div className="ml-auto flex shrink-0 items-center gap-1">{trailing}</div> : null}
    </div>
  );
}
