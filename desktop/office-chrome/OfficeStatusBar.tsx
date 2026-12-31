// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "../src/classNames";
import { Button } from "../src/controls/Button";
import { IconButton } from "../src/controls/IconButton";

export interface OfficeStatusBarProps {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  zoom?: {
    percent: number;
    min?: number;
    max?: number;
    onChange: (percent: number) => void;
    onReset?: () => void;
  };
  className?: string;
}

export function OfficeStatusBar({ left, center, right, zoom, className }: OfficeStatusBarProps) {
  const min = zoom?.min ?? 25;
  const max = zoom?.max ?? 400;

  return (
    <footer
      role="status"
      aria-live="polite"
      data-slot="office-status-bar"
      className={cn(
        "flex h-7 shrink-0 items-center justify-between gap-3 border-t border-charcoal-border bg-charcoal-bg px-3 text-caption text-cream-muted select-none",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">{left}</div>
      {center ? <div className="flex min-w-0 items-center gap-2">{center}</div> : null}
      <div className="flex shrink-0 items-center gap-2">
        {right}
        {zoom ? (
          <div className="flex items-center gap-1">
            <IconButton
              label="Zoom out"
              tooltipSide="top"
              className="size-5"
              onClick={() => zoom.onChange(Math.max(min, zoom.percent - 10))}
            >
              <Minus size={13} strokeWidth={1.75} />
            </IconButton>
            <Button
              type="button"
              variant="quiet"
              size="sm"
              onClick={() => (zoom.onReset ? zoom.onReset() : zoom.onChange(100))}
              className="h-5 min-w-[44px] justify-center px-1.5 font-mono text-micro text-cream tabular-nums"
            >
              {Math.round(zoom.percent)}%
            </Button>
            <IconButton
              label="Zoom in"
              tooltipSide="top"
              className="size-5"
              onClick={() => zoom.onChange(Math.min(max, zoom.percent + 10))}
            >
              <Plus size={13} strokeWidth={1.75} />
            </IconButton>
          </div>
        ) : null}
      </div>
    </footer>
  );
}
