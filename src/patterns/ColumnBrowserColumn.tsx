import { ChevronRight } from "lucide-react";
import {
  useEffect,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { cn } from "../class_names";
import { RowItem } from "../display/RowItem";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "../overlays/ContextMenu";
import type { CollectionDragItemProps } from "./collection/collection_drag";
import {
  childStride,
  useCollectionStep,
  useVirtualItems,
} from "./collection/collection_virtual";

/** One item in a ColumnBrowser column: a file or a folder. */
export type ColumnBrowserRow = {
  id: string;
  label: string;
  /** What the item is, before its name, at the glyph size. */
  icon?: ReactNode;
  /** A folder: a chevron at its end, and with `drag` a place to drop. */
  folder: boolean;
  /** Drawn faint, such as a hidden file or one cut to be moved. */
  dim?: boolean;
  /** Small marks right after the name, such as its Finder tags (`TagDots`). */
  marks?: ReactNode;
};

/** One column: a folder's items, null while they load, or why they couldn't be read. */
export type ColumnBrowserColumn = {
  id: string;
  rows: ColumnBrowserRow[] | null;
  /** Shown as one muted line instead of the rows. */
  error?: string;
  /** The ids picked in this column; in a column before the last, the folder open after it. */
  selected: ReadonlyArray<string>;
};

/** Estimated single row height and gap in spacing steps for virtualization before measurement. */
const rowSteps = 7;
const gapSteps = 0.5;

/** A row's id in the page, for `aria-activedescendant`. */
export function columnRowDomId(base: string, column: number, row: number) {
  return `${base}-c${column}-r${row}`;
}

/** One row: the list row's shape, its icon, its name and marks, and a chevron at the end of a folder. */
function Row({
  row,
  domId,
  picked,
  strong,
  menuOpen,
  dragProps,
  onPick,
  onOpen,
  onMenu,
}: {
  row: ColumnBrowserRow;
  domId: string;
  picked: boolean;
  /** In the column the keyboard is in, so its pick washes stronger while the browser has focus. */
  strong: boolean;
  menuOpen: boolean;
  dragProps?: CollectionDragItemProps;
  onPick: (event: MouseEvent) => void;
  onOpen: () => void;
  onMenu: (event: MouseEvent) => void;
}) {
  return (
    <RowItem
      {...dragProps}
      id={domId}
      role="option"
      aria-selected={picked}
      slotName="column-browser-row"
      group={false}
      data-picked={picked || undefined}
      className={cn(
        "w-full cursor-default select-none text-control text-cream",
        picked
          ? cn(
              "bg-row-active",
              strong && "group-focus-within/columns:bg-control-active",
            )
          : menuOpen
            ? "bg-row-hover"
            : "hover:bg-row-hover",
        row.dim && "opacity-50",
      )}
      onClick={onPick}
      onDoubleClick={onOpen}
      onContextMenu={onMenu}
    >
      {row.icon ? (
        <span
          aria-hidden="true"
          className="flex shrink-0 items-center text-cream-muted [&_img]:size-(--ui-icon) [&>svg.lucide]:size-(--ui-icon)"
        >
          {row.icon}
        </span>
      ) : null}
      <OverflowFadeText
        full
        className={row.marks ? "min-w-0 shrink" : "flex-1"}
      >
        {row.label}
      </OverflowFadeText>
      {row.marks ? (
        <>
          <span className="flex shrink-0 items-center">{row.marks}</span>
          <span aria-hidden="true" className="flex-1" />
        </>
      ) : null}
      {row.folder ? (
        <ChevronRight
          aria-hidden="true"
          className="size-(--ui-icon-detail) shrink-0 text-cream-muted"
        />
      ) : null}
    </RowItem>
  );
}

/**
 * One column of a ColumnBrowser: a listbox of its rows that scrolls on its own. Only the rows in
 * view are drawn, so a folder of thousands stays quick. While its rows load it shows one spinner; a
 * failure is one muted line.
 */
export function ColumnBrowserList({
  column,
  index,
  base,
  label,
  active,
  cursor,
  menuRow,
  menu,
  hasMenu,
  onMenuOpenChange,
  dragProps,
  onFocus,
  onKeyDown,
  onPick,
  onOpen,
  onSpace,
  onMenu,
  reveal,
}: {
  column: ColumnBrowserColumn;
  index: number;
  base: string;
  label: string;
  /** The column the keyboard is in: the tab stop, and its picks wash stronger while focused. */
  active: boolean;
  /** The row the keyboard is on. */
  cursor: string | undefined;
  /** The row whose menu is open. */
  menuRow: string | undefined;
  /** That row's menu rows, while it is this column's. */
  menu: ReactNode;
  /** Whether rows have a menu at all. */
  hasMenu: boolean;
  onMenuOpenChange: (open: boolean) => void;
  dragProps: (row: ColumnBrowserRow) => CollectionDragItemProps | undefined;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onPick: (id: string, event: MouseEvent) => void;
  onOpen: (id: string) => void;
  onSpace?: () => void;
  onMenu: (id: string, event: MouseEvent) => void;
  /** Scrolls this row into view each time a new one is handed in. */
  reveal?: { row: number };
}) {
  const rows = column.rows;
  const step = useCollectionStep();
  const rowGap = gapSteps * step;
  const virtual = useVirtualItems({
    count: rows?.length ?? 0,
    estimate: (rowSteps + gapSteps) * step,
    self: true,
    measure: (element) =>
      childStride(element, 1, ":scope > [data-slot=column-browser-row]"),
  });
  const scrollTo = virtual.reveal;
  useEffect(() => {
    if (reveal) scrollTo(reveal.row);
  }, [reveal, scrollTo]);
  const gap = (height: number) =>
    height > rowGap ? (
      <div
        aria-hidden="true"
        className="shrink-0"
        style={{ height: height - rowGap }}
      />
    ) : null;
  const openMenu = (event: MouseEvent) => {
    if (
      !hasMenu ||
      !(event.target as Element).closest("[data-slot=column-browser-row]")
    )
      event.preventDefault();
  };
  const cursorIndex =
    rows && cursor !== undefined
      ? rows.findIndex((row) => row.id === cursor)
      : -1;
  return (
    <ContextMenu onOpenChange={onMenuOpenChange}>
      <ContextMenuTrigger asChild onContextMenu={openMenu}>
        <div
          ref={virtual.ref}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          aria-busy={rows === null && !column.error ? true : undefined}
          aria-activedescendant={
            cursorIndex >= 0
              ? columnRowDomId(base, index, cursorIndex)
              : undefined
          }
          tabIndex={active ? 0 : -1}
          data-column-index={index}
          data-collection-zone={column.id}
          data-active={active || undefined}
          data-slot="column-browser-column"
          className="group/column flex h-full w-60 shrink-0 flex-col gap-0.5 overflow-y-auto p-1 outline-none"
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          onClick={(event) => {
            if (event.target === event.currentTarget) onSpace?.();
          }}
        >
          {column.error ? (
            <Text size="meta" tone="muted" wrap className="px-2 py-2">
              {column.error}
            </Text>
          ) : rows === null ? (
            <PaneLoading label={`Loading ${label}`} />
          ) : (
            <>
              {gap(virtual.before)}
              {rows.slice(virtual.start, virtual.end).map((row, at) => {
                const rowIndex = virtual.start + at;
                return (
                  <Row
                    key={row.id}
                    row={row}
                    domId={columnRowDomId(base, index, rowIndex)}
                    picked={column.selected.includes(row.id)}
                    strong={active}
                    menuOpen={menuRow === row.id}
                    dragProps={dragProps(row)}
                    onPick={(event) => onPick(row.id, event)}
                    onOpen={() => onOpen(row.id)}
                    onMenu={(event) => onMenu(row.id, event)}
                  />
                );
              })}
              {gap(virtual.after)}
            </>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>{menu}</ContextMenuContent>
    </ContextMenu>
  );
}
