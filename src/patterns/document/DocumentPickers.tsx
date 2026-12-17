import { MenuBullet } from "../../overlays/MenuBullet";
import { useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { MenuChevron } from "../../overlays/MenuChevron";
import { RotateCcw } from "lucide-react";
import { cn } from "../../class_names";
import { DropdownMenuContent } from "../../overlays/DropdownMenu";
import { Popover, PopoverContent, PopoverTrigger } from "../../overlays/Popover";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import "./document_paper.css";

export const DOCS_TEXT_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Black", hex: "#000000" },
  { label: "Dark gray 4", hex: "#434343" },
  { label: "Dark gray 3", hex: "#666666" },
  { label: "Dark gray 2", hex: "#999999" },
  { label: "Dark gray 1", hex: "#b7b7b7" },
  { label: "Gray", hex: "#cccccc" },
  { label: "Light gray 1", hex: "#d9d9d9" },
  { label: "Light gray 2", hex: "#efefef" },
  { label: "Light gray 3", hex: "#f3f3f3" },
  { label: "White", hex: "#ffffff" },

  { label: "Red berry", hex: "#980000" },
  { label: "Red", hex: "#ff0000" },
  { label: "Orange", hex: "#ff9900" },
  { label: "Yellow", hex: "#ffff00" },
  { label: "Green", hex: "#00ff00" },
  { label: "Cyan", hex: "#00ffff" },
  { label: "Cornflower blue", hex: "#4a86e8" },
  { label: "Blue", hex: "#0000ff" },
  { label: "Purple", hex: "#9900ff" },
  { label: "Magenta", hex: "#ff00ff" },

  { label: "Light red berry 1", hex: "#dd7e6b" },
  { label: "Light red 1", hex: "#ea9999" },
  { label: "Light orange 1", hex: "#f9cb9c" },
  { label: "Light yellow 1", hex: "#ffe599" },
  { label: "Light green 1", hex: "#b6d7a8" },
  { label: "Light cyan 1", hex: "#a2c4c9" },
  { label: "Light cornflower 1", hex: "#a4c2f4" },
  { label: "Light blue 1", hex: "#9fc5e8" },
  { label: "Light purple 1", hex: "#b4a7d6" },
  { label: "Light magenta 1", hex: "#d5a6bd" },

  { label: "Dark red berry 1", hex: "#a61c00" },
  { label: "Dark red 1", hex: "#cc0000" },
  { label: "Dark orange 1", hex: "#e69138" },
  { label: "Dark yellow 1", hex: "#f1c232" },
  { label: "Dark green 1", hex: "#6aa84f" },
  { label: "Dark cyan 1", hex: "#45818e" },
  { label: "Dark cornflower 1", hex: "#3c78d8" },
  { label: "Dark blue 1", hex: "#3d85c6" },
  { label: "Dark purple 1", hex: "#674ea7" },
  { label: "Dark magenta 1", hex: "#a64d79" },

  { label: "Dark red berry 2", hex: "#5b0f00" },
  { label: "Dark red 2", hex: "#660000" },
  { label: "Dark orange 2", hex: "#783f04" },
  { label: "Dark yellow 2", hex: "#7f6000" },
  { label: "Dark green 2", hex: "#274e13" },
  { label: "Dark cyan 2", hex: "#0c343d" },
  { label: "Dark cornflower 2", hex: "#1c4587" },
  { label: "Dark blue 2", hex: "#073763" },
  { label: "Dark purple 2", hex: "#20124d" },
  { label: "Dark magenta 2", hex: "#4c1130" },
];

export const DOCS_HIGHLIGHT_SWATCHES: ReadonlyArray<{ label: string; name: string; hex: string }> = [
  { label: "Yellow", name: "yellow", hex: "#fef08a" },
  { label: "Green", name: "green", hex: "#86efac" },
  { label: "Cyan", name: "cyan", hex: "#67e8f9" },
  { label: "Magenta", name: "magenta", hex: "#f0abfc" },
  { label: "Blue", name: "blue", hex: "#93c5fd" },
  { label: "Red", name: "red", hex: "#fca5a5" },
  { label: "Dark blue", name: "darkBlue", hex: "#1d4ed8" },
  { label: "Dark cyan", name: "darkCyan", hex: "#0e7490" },
  { label: "Dark green", name: "darkGreen", hex: "#15803d" },
  { label: "Dark magenta", name: "darkMagenta", hex: "#86198f" },
  { label: "Dark red", name: "darkRed", hex: "#991b1b" },
  { label: "Dark yellow", name: "darkYellow", hex: "#a16207" },
  { label: "Dark gray", name: "darkGray", hex: "#4b5563" },
  { label: "Light gray", name: "lightGray", hex: "#d1d5db" },
  { label: "Black", name: "black", hex: "#111111" },
];

export function DocumentMenuContent({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuContent>) {
  return <DropdownMenuContent className={cn("doc-menu-content", className)} {...props} />;
}

export function DocumentColorPicker({
  label,
  mode,
  activeValue,
  trigger,
  onSelect,
}: {
  label: string;
  mode: "text" | "highlight";
  activeValue: string;
  trigger: ReactNode;
  onSelect: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" aria-label={label}>
        <div className="doc-picker-popover">
          {mode === "text" ? (
          <>
            <div className="doc-swatch-grid">
              {DOCS_TEXT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  aria-label={swatch.label}
                  className="doc-swatch-cell"
                  data-active={activeValue.toLowerCase() === swatch.hex.toLowerCase()}
                  style={{ backgroundColor: swatch.hex }}
                  onClick={() => {
                    onSelect(swatch.hex);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="doc-picker-reset"
              onClick={() => {
                onSelect("#111111");
                setOpen(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 opacity-70" />
              <span>Automatic</span>
            </button>
          </>
        ) : (
          <>
            <div className="doc-swatch-grid doc-swatch-grid-highlight">
              {DOCS_HIGHLIGHT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  aria-label={swatch.label}
                  className="doc-swatch-cell"
                  data-active={activeValue === swatch.name}
                  style={{ backgroundColor: swatch.hex }}
                  onClick={() => {
                    onSelect(swatch.name);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="doc-picker-reset"
              onClick={() => {
                onSelect("none");
                setOpen(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 opacity-70" />
              <span>No highlight</span>
            </button>
          </>
        )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

const STYLE_PREVIEW_META: Record<string, { fontSize: number; fontWeight?: number; italic?: boolean; opacity?: number }> = {
  Normal: { fontSize: 13 },
  Title: { fontSize: 22, fontWeight: 700 },
  Subtitle: { fontSize: 14, opacity: 0.72 },
  "Heading 1": { fontSize: 18, fontWeight: 700 },
  "Heading 2": { fontSize: 16, fontWeight: 600 },
  "Heading 3": { fontSize: 14, fontWeight: 600 },
  "Heading 4": { fontSize: 13, fontWeight: 600 },
  Quote: { fontSize: 13, italic: true, opacity: 0.8 },
};

export function DocumentStylePicker({
  activeStyle,
  styles,
  onSelect,
}: {
  activeStyle: string;
  styles: string[];
  onSelect: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const display = activeStyle === "Normal" ? "Normal text" : activeStyle;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="quiet" size="sm" aria-label="Paragraph style">
          <Text size="caption" className="max-w-28">
            {display}
          </Text>
          <MenuChevron />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Paragraph styles">
        <div className="doc-picker-popover doc-style-list">
          {styles.map((name) => {
            const meta = STYLE_PREVIEW_META[name] ?? { fontSize: 13 };
            const isActive = activeStyle === name;
            return (
              <button
                key={name}
                type="button"
                className="doc-style-row"
                data-active={isActive}
                onClick={() => {
                  onSelect(name);
                  setOpen(false);
                }}
              >
                <span
                  style={{
                    fontSize: `${meta.fontSize}px`,
                    fontWeight: meta.fontWeight ?? 400,
                    fontStyle: meta.italic ? "italic" : "normal",
                    opacity: meta.opacity ?? 1,
                    lineHeight: 1.25,
                  }}
                >
                  {name === "Normal" ? "Normal text" : name}
                </span>
                <MenuBullet checked={isActive} />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DocumentFontPicker({
  activeFont,
  mixed,
  fonts,
  onSelect,
}: {
  activeFont: string;
  mixed?: boolean;
  fonts: ReadonlyArray<string>;
  onSelect: (family: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const needle = filter.trim().toLowerCase();
  const visible = needle ? fonts.filter((f) => f.toLowerCase().includes(needle)) : fonts;

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setFilter(""); }}>
      <PopoverTrigger asChild>
        <Button variant="quiet" size="sm" aria-label="Font family">
          <Text size="caption" className="max-w-24">
            {mixed ? "Mixed" : activeFont}
          </Text>
          <MenuChevron />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Font family">
        <div className="doc-picker-popover doc-font-menu">
          <Input
            placeholder="Search fonts..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div className="doc-font-list">
            {visible.map((family) => {
              const isActive = !mixed && activeFont.toLowerCase() === family.toLowerCase();
              return (
                <button
                  key={family}
                  type="button"
                  className="doc-font-row"
                  data-active={isActive}
                  style={{ fontFamily: family }}
                  onClick={() => {
                    onSelect(family);
                    setOpen(false);
                    setFilter("");
                  }}
                >
                  <span>{family}</span>
                  <MenuBullet checked={isActive} />
                </button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
