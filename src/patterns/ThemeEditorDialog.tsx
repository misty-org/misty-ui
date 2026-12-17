// T3 Code ThemeEditorPanel.tsx at 3230a8a3. Copyright (c) 2026 T3 Tools Inc.
// MIT, see NOTICE. Edit one appearance at a time and retain the other half.
import { useState, type KeyboardEvent } from "react";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { CustomColorSwatch, ColorSwatch } from "../controls/ColorSwatch";
import { Input } from "../controls/Input";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import {
  type ChromeMode,
  type ChromePalette,
  chromeCanvasReadable,
  chromeColorLiteral,
  chromeColorTokens,
  parseChromePalette,
  standardChromeColors,
} from "./theme_palette";

const colors = {
  dark: ["#0f0f11", "#161f24", "#211824", "#17241c"],
  light: ["#fbfbfc", "#eef7fb", "#fcf2ff", "#effbf3"],
  accent: ["#5186e8", "#9966cc", "#d95784", "#168c74"],
};
export function ThemeEditorDialog({
  initial,
  appearance,
  error,
  onApply,
  onClose,
  onKeyDown,
}: {
  initial: ChromePalette;
  appearance: ChromeMode;
  error?: string;
  onApply(value: ChromePalette): void;
  onClose(): void;
  onKeyDown?(event: KeyboardEvent<HTMLDivElement>): void;
}) {
  const [mode, setMode] = useState(appearance);
  const [draft, setDraft] = useState<ChromePalette>(initial);
  const selected = draft[mode] ?? standardChromeColors[mode];
  const valid = parseChromePalette(draft);
  const canvasOk = chromeCanvasReadable(mode, selected.canvas);
  const ready = canvasOk && chromeColorLiteral(selected.accent);
  const base = standardChromeColors[mode];
  const sample = chromeColorTokens(mode, ready ? selected : base);
  const ink = mode === "dark" ? "#e6e6e9" : "#26262a";
  function control(key: "canvas" | "accent", label: string) {
    const change = (value: string) =>
      setDraft({ ...draft, [mode]: { ...selected, [key]: value } });
    const value = selected[key];
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Text className="w-16" size="control">
          {label}
        </Text>
        <div className="flex items-center gap-2">
          {colors[key === "canvas" ? mode : "accent"].map((color) => (
            <ColorSwatch
              key={color}
              label={label + " " + color}
              color={color}
              selected={color === value.toLowerCase()}
              onClick={() => change(color)}
            />
          ))}
          <CustomColorSwatch
            label={"Choose " + label.toLowerCase() + " color"}
            value={chromeColorLiteral(value) ? value : base[key]}
            onChange={change}
          />
        </div>
        <Input
          aria-label={label + " hex color"}
          value={value}
          maxLength={7}
          className="ml-auto w-28 font-mono"
          onChange={(e) => change(e.target.value)}
        />
      </div>
    );
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll" onKeyDown={onKeyDown}>
        <DialogHeader>
          <DialogTitle>Theme editor</DialogTitle>
          <DialogDescription>
            Customize workspace colors for this desktop. Your system appearance
            setting stays the same.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-4">
            <ChoiceGroup
              label="Appearance colors"
              value={mode}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              onChange={setMode}
              fill
            />
            <div
              className="grid grid-cols-[2fr_3fr] overflow-hidden rounded-lg border"
              aria-label="Theme preview"
              style={{
                backgroundColor: sample["--misty-theme-bg"],
                borderColor: sample["--misty-theme-border-strong"],
                color: ink,
              }}
            >
              <div
                className="flex flex-col gap-1 p-2 text-control"
                style={{ backgroundColor: sample["--misty-theme-sidebar"] }}
              >
                <div
                  className="rounded-md px-2 py-1"
                  style={{ backgroundColor: sample["--misty-theme-active"] }}
                >
                  Workspace
                </div>
                <div
                  className="px-2 py-1"
                  style={{ color: sample["--misty-theme-text-muted"] }}
                >
                  Activity
                </div>
              </div>
              <div className="flex flex-col justify-center gap-1 px-3 text-control">
                <strong>New thread</strong>
                <span style={{ color: sample["--misty-theme-text-muted"] }}>
                  Start a conversation
                </span>
              </div>
            </div>
            {control("canvas", "Canvas")}
            {control("accent", "Accent")}
            {!ready ? (
              <Text role="alert" size="control" tone="danger">
                {!chromeColorLiteral(selected.canvas) ||
                !chromeColorLiteral(selected.accent)
                  ? "Use a # followed by six hexadecimal digits."
                  : mode === "light"
                    ? "Choose a lighter canvas for readable text."
                    : "Choose a darker canvas for readable text."}
              </Text>
            ) : !valid ? (
              <Text role="alert" tone="danger" size="control">
                Check the other appearance before applying.
              </Text>
            ) : null}
            {error && (
              <Text role="alert" tone="danger" size="control">
                {error}
              </Text>
            )}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            className="mr-auto"
            disabled={!draft[mode]}
            onClick={() => {
              const reset = { ...draft };
              delete reset[mode];
              setDraft(reset);
            }}
          >
            {mode === "dark" ? "Reset dark" : "Reset light"}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              if (valid) onApply(valid);
            }}
          >
            Apply colors
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
