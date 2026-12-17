// Adapted from T3 Code apps/web/src/components/chat/ImageAnnotationOverlay.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc. See NOTICE.
import { Eraser, MoveUpRight, Pencil, Type, Undo2 } from "lucide-react";
import type { Ref } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";

export const TOOL_SHORTCUTS = {
  d: "draw",
  e: "erase",
  a: "arrow",
  t: "text",
} as const;
export type AnnotationTool =
  (typeof TOOL_SHORTCUTS)[keyof typeof TOOL_SHORTCUTS];

const swatches = ["Red", "Orange", "Green", "Blue", "Purple", "Ink"] as const;
export type Swatch = (typeof swatches)[number];

export function AnnotationTools({
  tool,
  selectTool,
  saving,
  undo,
  canUndo,
  color,
  onColor,
  onExit,
  done,
  doneButtonRef,
}: {
  tool: AnnotationTool;
  selectTool(tool: AnnotationTool): void;
  saving: boolean;
  undo(): void;
  canUndo: boolean;
  color: Swatch;
  onColor(swatch: Swatch): void;
  onExit(): void;
  done(): Promise<void>;
  doneButtonRef: Ref<HTMLButtonElement>;
}) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-1">
      <div role="group" aria-label="Drawing tool" className="flex">
        {(
          [
            ["draw", "Draw freehand", Pencil],
            ["arrow", "Draw an arrow", MoveUpRight],
            ["text", "Add a text label", Type],
            ["erase", "Erase a stroke", Eraser],
          ] as const
        ).map(([key, label, Icon]) => (
          <IconButton
            key={key}
            label={label}
            disabled={saving}
            aria-pressed={tool === key}
            onClick={() => selectTool(key)}
          >
            <Icon />
          </IconButton>
        ))}
        <IconButton
          label="Undo annotation"
          disabled={saving || !canUndo}
          onClick={undo}
        >
          <Undo2 />
        </IconButton>
      </div>
      <div role="group" aria-label="Stroke color" className="flex">
        {swatches.map((swatch) => (
          <IconButton
            key={swatch}
            label={swatch}
            disabled={saving}
            aria-pressed={color === swatch}
            onClick={() => onColor(swatch)}
          >
            <span
              aria-hidden
              className="size-4 rounded-full"
              style={{
                backgroundColor:
                  "var(--tone-group-" + swatch.toLowerCase() + ")",
              }}
            />
          </IconButton>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="quiet" disabled={saving} onClick={onExit}>
          Cancel
        </Button>
        <Button
          ref={doneButtonRef}
          variant="primary"
          disabled={saving}
          onClick={() => void done()}
        >
          {saving ? "Saving" : "Save"}
        </Button>
      </div>
    </div>
  );
}
