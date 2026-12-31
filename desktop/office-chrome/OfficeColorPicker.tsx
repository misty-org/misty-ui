// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "../src/classNames";
import { Button } from "../src/controls/Button";
import { Input } from "../src/controls/Input";
import { Popover, PopoverContent, PopoverTrigger } from "../src/overlays/Popover";

const DEFAULT_SWATCHES = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff",
  "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff", "#ff00ff",
  "#e6b8af", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#c9daf8", "#cfe2f3", "#d9d2e9", "#ead1dc",
  "#dd7e6b", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a2c4c9", "#a4c2f4", "#9fc5e8", "#b4a7d6", "#d5a6bd",
  "#cc4125", "#e06666", "#f6b26b", "#ffd966", "#93c47d", "#76a5af", "#6d9eeb", "#6fa8dc", "#8e7cc3", "#c27ba0",
  "#a61c00", "#cc0000", "#e69138", "#f1c232", "#6aa84f", "#45818e", "#3c78d8", "#3d85c6", "#674ea7", "#a64d79",
];

export interface OfficeColorPickerProps {
  value?: string | null;
  onChange: (color: string | null) => void;
  swatches?: readonly string[];
  resetLabel?: string;
  trigger: React.ReactNode;
  title?: string;
}

export function OfficeColorPicker({
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  resetLabel = "Automatic",
  trigger,
  title,
}: OfficeColorPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [hex, setHex] = React.useState(value ?? "");

  React.useEffect(() => {
    setHex(value ?? "");
  }, [value]);

  const normalized = (value ?? "").toLowerCase();

  const applyHex = () => {
    const clean = hex.trim();
    if (!clean) {
      onChange(null);
      setOpen(false);
      return;
    }
    const candidate = clean.startsWith("#") ? clean : `#${clean}`;
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(candidate)) {
      onChange(candidate);
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start">
        <div className="w-[240px] p-1">
          {title ? <div className="mb-2 text-caption font-medium text-cream-muted">{title}</div> : null}
        <div className="grid grid-cols-10 gap-1">
          {swatches.map((color) => {
            const active = normalized === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                aria-label={color}
                aria-pressed={active}
                onClick={() => {
                  onChange(color);
                  setOpen(false);
                }}
                className={cn(
                  "flex size-5 items-center justify-center rounded-[4px] border border-charcoal-border-strong transition-transform hover:scale-110",
                  active && "ring-1 ring-cream-bright ring-offset-1 ring-offset-charcoal-card",
                )}
                style={{ backgroundColor: color }}
              >
                {active ? (
                  <Check
                    size={11}
                    strokeWidth={2.5}
                    className={color === "#ffffff" || color === "#f3f3f3" || color === "#efefef" ? "text-black" : "text-white"}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-charcoal-border pt-2">
          <Input
            variant="compact"
            value={hex}
            placeholder="#000000"
            aria-label="Hex color"
            onChange={(e) => setHex(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyHex();
              }
            }}
            className="h-7 flex-1 font-mono text-caption"
          />
          <Button size="sm" variant="secondary" onClick={applyHex} className="h-7 px-2 text-caption">
            Apply
          </Button>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className="h-7 px-2 text-caption"
          >
            {resetLabel}
          </Button>
        </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
