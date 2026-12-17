// Ported from Orca components/editor/csv/grid/CsvGrid.tsx.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "../../../controls/Button";
import { Text } from "../../../display/Text";
import { CsvColumnResizeHandle } from "./CsvColumnResizeHandle";
import { CsvGridCell } from "./CsvGridCell";
import type { CsvGridInteraction } from "./csv_grid_interaction";
import type { CsvColumnWidths } from "./csv_column_widths";
import { ROW_HEIGHT, useCsvViewport } from "./use_csv_viewport";

// Keep the scroll surface below Chromium's layout extent limit.
const SCROLL_WINDOW_ROWS = 500_000;

export function CsvGrid({
  header,
  rowCount,
  columnCount,
  sampleRows,
  getRow,
  onVisibleRows,
  onOpenUrl,
  interaction,
  columnWidths,
  onColumnWidthsChange,
}: {
  header: string[];
  rowCount: number;
  columnCount: number;
  sampleRows: string[][];
  getRow: (index: number) => string[] | undefined;
  onOpenUrl?: (url: string) => void;
  onVisibleRows?: (first: number, last: number) => void;
  interaction?: CsvGridInteraction;
  columnWidths?: CsvColumnWidths;
  onColumnWidthsChange?: (widths: CsvColumnWidths) => void;
}): React.JSX.Element {
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const gridId = useId();
  const dragging = useRef(false);
  const scrolledFocusVersion = useRef(-1);
  const focusGrid = (): void => gridRef.current?.focus({ preventScroll: true });
  const [requestedWindowStart, setWindowStart] = useState(0);
  const windowStart = Math.min(
    requestedWindowStart,
    Math.floor(Math.max(0, rowCount - 1) / SCROLL_WINDOW_ROWS) *
      SCROLL_WINDOW_ROWS,
  );
  const [localWidths, setLocalWidths] = useState<CsvColumnWidths>({});
  const widthOverrides = columnWidths ?? localWidths;
  const rowNumberWidth = Math.max(48, String(rowCount).length * 8 + 16);
  const widths = useMemo(() => {
    const result = Array.from({ length: columnCount }, () => 80);
    for (const row of [header, ...sampleRows.slice(0, 200)]) {
      row.forEach((cell, index) => {
        if (index < columnCount) {
          result[index] = Math.max(
            result[index]!,
            Math.min(320, cell.length * 7 + 24),
          );
        }
      });
    }
    return result;
  }, [header, sampleRows, columnCount]);

  const count = Math.min(
    SCROLL_WINDOW_ROWS,
    Math.max(0, rowCount - windowStart),
  );
  const { virtualRows, virtualColumns, totalWidth, reveal } = useCsvViewport(
    scrollRef,
    count,
    rowNumberWidth,
    widths,
    widthOverrides,
  );
  const first = virtualRows[0]?.index;
  const last = virtualRows.at(-1)?.index;
  useEffect(() => {
    if (first !== undefined && last !== undefined) {
      onVisibleRows?.(first + windowStart, last + windowStart);
    }
  }, [first, last, windowStart, onVisibleRows]);
  const resize = useCallback(
    (index: number, width: number) => {
      const next = { ...widthOverrides, [index]: width };
      if (onColumnWidthsChange) {
        onColumnWidthsChange(next);
      } else {
        setLocalWidths(next);
      }
    },
    [onColumnWidthsChange, widthOverrides],
  );
  const reset = (index: number): void => {
    const next = { ...widthOverrides };
    delete next[index];
    if (onColumnWidthsChange) {
      onColumnWidthsChange(next);
    } else {
      setLocalWidths(next);
    }
  };
  const active = interaction?.selection?.focus;
  useLayoutEffect(() => {
    if (!active || scrolledFocusVersion.current === interaction?.focusVersion) {
      return;
    }
    if (interaction?.editing) {
      scrolledFocusVersion.current = interaction.focusVersion;
      return;
    }
    const targetWindow =
      Math.floor(Math.max(0, active.row - 1) / SCROLL_WINDOW_ROWS) *
      SCROLL_WINDOW_ROWS;
    if (targetWindow !== windowStart) {
      setWindowStart(targetWindow);
      return;
    }
    reveal(active.row - windowStart, active.column);
    scrolledFocusVersion.current = interaction?.focusVersion ?? -1;
  }, [
    active,
    interaction?.editing,
    interaction?.focusVersion,
    reveal,
    windowStart,
  ]);
  useEffect(() => {
    const finish = (): void => {
      dragging.current = false;
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", finish);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", finish);
    };
  }, []);
  const pointerCell = (
    event: React.PointerEvent,
  ): { row: number; column: number } | null => {
    if (
      !(event.target instanceof Element) ||
      event.target.closest('a,button,textarea,[role="separator"]')
    ) {
      return null;
    }
    const cell = event.target.closest("[data-csv-row]");
    if (!cell) {
      return null;
    }
    const row = Number(cell.getAttribute("data-csv-row"));
    const column = Number(cell.getAttribute("data-csv-column"));
    return Number.isInteger(row) && Number.isInteger(column)
      ? { row, column }
      : null;
  };
  const activeMounted =
    active &&
    virtualColumns.some((column) => column.index === active.column) &&
    (active.row === 0 ||
      virtualRows.some((row) => row.index + windowStart + 1 === active.row));

  const gridTemplate = `${rowNumberWidth}px ${Math.max(0, (virtualColumns[0]?.start ?? rowNumberWidth) - rowNumberWidth)}px ${virtualColumns.map((column) => `${column.size}px`).join(" ")} ${Math.max(0, totalWidth - (virtualColumns.at(-1)?.end ?? rowNumberWidth))}px`;
  const moveWindow = (start: number): void => {
    setWindowStart(start);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };
  return (
    <>
      <div
        ref={scrollRef}
        data-testid="csv-scroll"
        className="relative min-h-0 flex-1 overflow-auto font-mono text-meta"
        onScroll={(event) => {
          if (!interaction?.editing) {
            return;
          }
          const position = interaction.editing.position;
          const cell = gridRef.current
            ?.querySelector(
              `[data-csv-row="${position.row}"][data-csv-column="${position.column}"]`,
            )
            ?.getBoundingClientRect();
          const viewport = event.currentTarget.getBoundingClientRect();
          // Caret visibility can scroll a clipped input while the user is still typing.
          if (
            cell &&
            cell.bottom > viewport.top + (position.row ? ROW_HEIGHT : 0) &&
            cell.top < viewport.bottom &&
            cell.right > viewport.left &&
            cell.left < viewport.right
          ) {
            return;
          }
          if (!interaction.commit()) {
            reveal(position.row - windowStart, position.column);
          }
        }}
      >
        <div
          ref={gridRef}
          role={interaction ? "grid" : "table"}
          data-testid="csv-grid"
          data-csv-owner={interaction?.ownerId}
          tabIndex={interaction ? 0 : undefined}
          aria-label={interaction ? "CSV editor" : undefined}
          aria-activedescendant={
            activeMounted
              ? `${gridId}-${active.row}-${active.column}`
              : undefined
          }
          onKeyDown={interaction?.keyDown}
          onCopy={interaction?.copy}
          onPaste={interaction?.paste}
          onPointerDown={(event) => {
            const cell = pointerCell(event);
            if (!interaction || !cell || event.button !== 0) {
              return;
            }
            event.preventDefault();
            if (interaction.select(cell.row, cell.column, event.shiftKey)) {
              dragging.current = true;
              focusGrid();
            }
          }}
          onPointerMove={(event) => {
            const cell = pointerCell(event);
            if (interaction && dragging.current && cell) {
              interaction.select(cell.row, cell.column, true);
            }
          }}
          aria-rowcount={rowCount + 1}
          aria-colcount={columnCount + 1}
          className="relative min-w-full"
          style={{ width: totalWidth }}
        >
          <div
            role="row"
            aria-rowindex={1}
            className="sticky top-0 z-10 grid bg-charcoal-card"
            style={{ gridTemplateColumns: gridTemplate, height: ROW_HEIGHT }}
          >
            <div
              role="columnheader"
              aria-colindex={1}
              className="sticky left-0 z-20 flex items-center justify-end border-b border-r  bg-charcoal-card px-2 font-normal text-cream-muted"
            >
              #
            </div>
            <div aria-hidden="true" />
            {virtualColumns.map((column) => (
              <CsvGridCell
                key={column.key}
                id={`${gridId}-0-${column.index}`}
                header
                value={header[column.index] ?? ""}
                row={0}
                column={column.index}
                interaction={interaction}
                focusGrid={focusGrid}
              >
                <CsvColumnResizeHandle
                  index={column.index}
                  width={column.size}
                  onResize={resize}
                  onReset={reset}
                />
              </CsvGridCell>
            ))}
            <div aria-hidden="true" />
          </div>
          <div
            className="relative"
            style={{ height: Math.max(0, count * ROW_HEIGHT) }}
          >
            {virtualRows.map((virtualRow) => {
              const index = virtualRow.index + windowStart;
              const row = getRow(index);
              return (
                <div
                  role="row"
                  aria-rowindex={index + 2}
                  aria-busy={row === undefined}
                  key={virtualRow.key}
                  data-index={index}
                  className="group absolute left-0 top-0 grid hover:bg-control-hover"
                  style={{
                    gridTemplateColumns: gridTemplate,
                    height: ROW_HEIGHT,
                    width: totalWidth,
                    transform: `translateY(${virtualRow.start - ROW_HEIGHT}px)`,
                  }}
                >
                  <div
                    role="rowheader"
                    aria-colindex={1}
                    className="sticky left-0 z-10 flex items-center justify-end border-b border-r  bg-charcoal-bg px-2 text-cream-muted group-hover:bg-charcoal-card"
                  >
                    {index + 1}
                  </div>
                  <div aria-hidden="true" />
                  {virtualColumns.map((column) => (
                    <CsvGridCell
                      key={column.key}
                      id={`${gridId}-${index + 1}-${column.index}`}
                      value={row ? (row[column.index] ?? "") : ""}
                      onOpenUrl={onOpenUrl}
                      row={index + 1}
                      column={column.index}
                      interaction={interaction}
                      focusGrid={focusGrid}
                    />
                  ))}
                  <div aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {rowCount > SCROLL_WINDOW_ROWS && (
        <div className="flex items-center gap-2 border-t  px-3 py-1 text-meta text-cream-muted">
          <Button
            variant="quiet"
            size="sm"
            disabled={windowStart === 0}
            onClick={() =>
              moveWindow(Math.max(0, windowStart - SCROLL_WINDOW_ROWS))
            }
          >
            Previous rows
          </Button>
          <Text size="meta">
            Rows {(windowStart + 1).toLocaleString()}–
            {Math.min(
              rowCount,
              windowStart + SCROLL_WINDOW_ROWS,
            ).toLocaleString()}
          </Text>
          <Button
            variant="quiet"
            size="sm"
            disabled={windowStart + SCROLL_WINDOW_ROWS >= rowCount}
            onClick={() => moveWindow(windowStart + SCROLL_WINDOW_ROWS)}
          >
            Next rows
          </Button>
        </div>
      )}
    </>
  );
}
