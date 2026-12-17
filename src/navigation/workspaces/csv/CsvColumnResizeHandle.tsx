// Ported from Orca components/editor/csv/grid/columns/CsvColumnResizeHandle.tsx.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { useEffect, useRef } from "react";
import {
  CSV_MIN_COLUMN_WIDTH,
  CSV_MAX_COLUMN_WIDTH,
} from "./csv_column_width_limits";

export function CsvColumnResizeHandle({
  index,
  width,
  onResize,
  onReset,
}: {
  index: number;
  width: number;
  onResize: (index: number, width: number) => void;
  onReset: (index: number) => void;
}): React.JSX.Element {
  const drag = useRef<{ x: number; width: number } | null>(null);
  const frame = useRef<number | null>(null);
  const pendingWidth = useRef(width);
  const resize = (next: number): void =>
    onResize(
      index,
      Math.max(CSV_MIN_COLUMN_WIDTH, Math.min(CSV_MAX_COLUMN_WIDTH, next)),
    );
  useEffect(
    () => () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
    },
    [],
  );
  const finish = (): void => {
    if (!drag.current) {
      return;
    }
    drag.current = null;
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
      resize(pendingWidth.current);
    }
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={"Resize column " + (index + 1)}
      aria-valuemin={CSV_MIN_COLUMN_WIDTH}
      aria-valuemax={CSV_MAX_COLUMN_WIDTH}
      aria-valuenow={width}
      className="absolute inset-y-0 right-0 w-2 cursor-col-resize touch-none select-none hover:bg-charcoal-active focus-visible:outline-none focus-visible:bg-cream-muted"
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width };
        pendingWidth.current = width;
      }}
      onPointerMove={(event) => {
        if (!drag.current) {
          return;
        }
        pendingWidth.current =
          drag.current.width + event.clientX - drag.current.x;
        if (frame.current === null) {
          frame.current = requestAnimationFrame(() => {
            frame.current = null;
            resize(pendingWidth.current);
          });
        }
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onBlur={finish}
      onDoubleClick={() => onReset(index)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          resize(
            width +
              (event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 40 : 8),
          );
        } else if (event.key === "Home") {
          event.preventDefault();
          onReset(index);
        }
      }}
    />
  );
}
