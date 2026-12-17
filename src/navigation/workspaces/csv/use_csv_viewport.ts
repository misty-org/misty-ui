// Orca CsvGrid uses uniform row heights and measured column widths. Misty's
// viewport computes those two visible ranges without another virtualizer.
import { useLayoutEffect, useMemo, useState, type RefObject } from "react";
import type { CsvColumnWidths } from "./csv_column_widths";

export const ROW_HEIGHT = 28;
const initial = { top: 0, left: 0, width: 640, height: 320 };

export function useCsvViewport(
  parent: RefObject<HTMLDivElement | null>,
  count: number,
  gutter: number,
  defaults: number[],
  widths: CsvColumnWidths,
) {
  const [rect, setRect] = useState(initial);
  useLayoutEffect(() => {
    const node = parent.current;
    if (!node) return;
    const update = () =>
      setRect({
        top: node.scrollTop,
        left: node.scrollLeft,
        width: node.clientWidth || initial.width,
        height: node.clientHeight || initial.height,
      });
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(update);
    observer?.observe(node);
    node.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer?.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [parent]);
  const all = useMemo(() => {
    let position = gutter;
    return defaults.map((measured, index) => {
      const size = widths[index] ?? measured;
      const start = position;
      position += size;
      return { key: index, index, size, start, end: position };
    });
  }, [gutter, defaults, widths]);
  const totalWidth = all.at(-1)?.end ?? gutter;
  const first = Math.max(0, Math.floor(rect.top / ROW_HEIGHT) - 12);
  const last = Math.min(
    count,
    Math.ceil((rect.top + rect.height) / ROW_HEIGHT) + 12,
  );
  const virtualRows = Array.from(
    { length: Math.max(0, last - first) },
    (_, offset) => {
      const index = offset + first;
      return { index, key: index, start: (index + 1) * ROW_HEIGHT };
    },
  );
  const virtualColumns = all.filter(
    (cell) =>
      cell.end >= rect.left - 160 && cell.start < rect.left + rect.width + 160,
  );
  function reveal(row: number, column: number) {
    const node = parent.current;
    const cell = all[column];
    if (!node || !cell) return;
    if (row === 0) node.scrollTop = 0;
    else if ((row - 1) * ROW_HEIGHT < node.scrollTop)
      node.scrollTop = (row - 1) * ROW_HEIGHT;
    else if ((row + 1) * ROW_HEIGHT > node.scrollTop + rect.height)
      node.scrollTop = (row + 1) * ROW_HEIGHT - rect.height;
    if (cell.start - gutter < node.scrollLeft)
      node.scrollLeft = cell.start - gutter;
    else if (cell.end > node.scrollLeft + rect.width)
      node.scrollLeft = Math.min(cell.end - rect.width, cell.start - gutter);
  }
  return { totalWidth, virtualRows, virtualColumns, reveal };
}
