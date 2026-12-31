// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "../src/classNames";
import { IconButton } from "../src/controls/IconButton";
import { Text } from "../src/display/Text";
import { OfficeGlyph } from "./OfficeIcons";

export interface OfficeSidePanelTab {
  id: string;
  label: string;
  icon?: string;
}

export interface OfficeSidePanelProps {
  open: boolean;
  title: string;
  icon?: string;
  side?: "left" | "right";
  widthClass?: string;
  tabs?: readonly OfficeSidePanelTab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  headerActions?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export function OfficeSidePanel({
  open,
  title,
  icon,
  side = "right",
  widthClass = "w-72",
  tabs,
  activeTab,
  onTabChange,
  headerActions,
  onClose,
  children,
  className,
}: OfficeSidePanelProps) {
  if (!open) return null;

  return (
    <aside
      aria-label={title}
      data-slot="office-side-panel"
      className={cn(
        "flex h-full min-h-0 shrink-0 flex-col bg-charcoal-sidebar text-cream",
        side === "right" ? "border-l border-charcoal-border" : "border-r border-charcoal-border",
        widthClass,
        className,
      )}
    >
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-charcoal-border px-3">
        {icon ? <OfficeGlyph name={icon} size={15} className="text-cream-muted" /> : null}
        <Text as="span" bare size="control" weight="medium" tone="bright" className="min-w-0 flex-1 truncate">
          {title}
        </Text>
        {headerActions}
        <IconButton label={`Close ${title}`} tooltipSide="bottom" onClick={onClose} className="size-6">
          <X size={15} strokeWidth={1.75} />
        </IconButton>
      </div>

      {tabs && tabs.length > 0 ? (
        <div
          role="tablist"
          aria-label={`${title} sections`}
          className="flex shrink-0 items-center gap-1 border-b border-charcoal-border px-2 py-1"
        >
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange?.(tab.id)}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-(--ui-control-radius) px-2 text-caption font-medium transition-colors",
                  active
                    ? "bg-control-active text-cream-bright"
                    : "text-cream-muted hover:bg-control-hover hover:text-cream",
                )}
              >
                {tab.icon ? <OfficeGlyph name={tab.icon} size={14} /> : null}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="misty-scrollbar-stable flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {children}
      </div>
    </aside>
  );
}
