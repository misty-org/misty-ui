import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { SectionHeading } from "../../layout/SectionHeading";
import { cn } from "../../class_names";
import { CollectionBoxLayer } from "./CollectionBoxLayer";
import { CollectionCreator, CollectionItemsGrid } from "./CollectionCards";
import { CollectionIconGrid, type CollectionZoom } from "./CollectionIconGrid";
import { collectionMemory, rememberCollection } from "./collection_memory";
import {
  CollectionItemsTable,
  type CollectionColumnWidths,
  type CollectionSort,
} from "./CollectionItemsTable";
import { useCollectionBox } from "./collection_box";
import { useCollectionDrag, type CollectionDrag } from "./collection_drag";
import {
  compareCollectionValues,
  hasItemActions,
  type CollectionColumn,
  type CollectionItem,
} from "./collection_item_types";

type GroupRun = { title: string; items: CollectionItem[] };

function groupRuns(items: CollectionItem[]): GroupRun[] | null {
  if (!items.some((item) => item.group !== undefined)) return null;
  const runs: GroupRun[] = [];
  for (const item of items) {
    const title = item.group ?? "";
    const last = runs[runs.length - 1];
    if (last && last.title === title) last.items.push(item);
    else runs.push({ title, items: [item] });
  }
  return runs;
}

/**
 * A collection's items as a sortable table (`view="list"`) or a grid of cards, each opening on a
 * press, with its actions in one ⋯ and on a right-click. With `drag` they move by dragging: onto
 * an item marked `dropTarget` (a folder) or onto the background (the open folder), ⌥ making it a
 * copy. In the list, the header sits right on its hairline, and every column's right edge is a
 * seam the person drags (or moves with the arrow keys) to size it, its line running down through
 * the rows while the list is hovered; a double-click on a seam fits the columns to the page again.
 * The list keeps its own step in from each side, so put it flush in its pane, with no padding
 * around it: the header's hairline then runs to both edges and its seams meet the bar's hairline
 * above. Only the rows in view are drawn, so a
 * collection of thousands stays quick: the scroller around it keeps its full height, `reveal`
 * brings an item that isn't drawn into view, and `onShownOrder` says the order the items are
 * drawn in and how many sit in a row, for a caller that moves a selection with the arrow keys.
 * Icon tiles keep room for a two-line name, so every tile is one height. In a grid, items that
 * carry a `group` sit under its heading, each run of them its own grid that draws only the rows in
 * view, such as photos under the month they were taken. With `onBoxSelect`, a box drawn from empty
 * space picks the items it touches, those scrolled out of view too; with `chooseColumns` the person
 * picks the list's columns from its header and drags them into order. For Finder's column view use
 * ColumnBrowser; for a tree, TreeRow.
 */
export function CollectionItems({
  items,
  categoryLabel = "Area",
  view = "list",
  creatorLabel = "Created by",
  columns,
  fields = [],
  columnSetId,
  showLastActivity = true,
  sortResetKey = "",
  stickyActions = false,
  gridLayout = "preview",
  listIcons = false,
  cardTitleLines = 1,
  zoom = 1,
  selectedIds = [],
  onSelect,
  remember,
  drag,
  sort: controlledSort,
  onSortChange,
  ordered = false,
  onShownOrder,
  reveal,
  idBase,
  onBoxSelect,
  chooseColumns = false,
}: {
  items: CollectionItem[];
  categoryLabel?: string;
  view?: "list" | "grid";
  creatorLabel?: string;
  columns?: CollectionColumn[];
  /** Metadata labels, in display order; also defines columns when there are no rows. */
  fields?: string[];
  columnSetId?: string;
  showLastActivity?: boolean;
  /** Reset a header sort when the owning surface changes its menu ordering or section. */
  sortResetKey?: string;
  /** Keep operational controls visible when a wide table scrolls horizontally. */
  stickyActions?: boolean;
  /**
   * Compact cards suit icon-based catalogs; preview cards emphasize artwork; `stage` puts a
   * full-bleed preview stage above a compact icon + metadata footer; `icons` is a file
   * manager's icon view, each item a large icon over its name with no card (CollectionIconGrid).
   */
  gridLayout?: "preview" | "compact" | "stage" | "icons";
  /**
   * List rows start with the item's icon in a framed tile, in its tone, and the title may take
   * two lines. `inline` keeps eight-step rows with the icon at the glyph size before the name, as a file
   * manager's list. Off, rows use eight steps and start with their text.
   */
  listIcons?: boolean | "inline";
  /** How many lines a compact card's title may take before it fades. */
  cardTitleLines?: 1 | 2;
  /** How big the `icons` grid draws its tiles: 0 small, 1 the default, 2 large. */
  zoom?: CollectionZoom;
  selectedIds?: string[];
  onSelect?: (event: MouseEvent, id: string, onOpen: () => void) => void;
  /**
   * Keeps the header sort, the columns chosen and the widths they were dragged to in
   * `misty.db` under this key; without it they last for the page.
   */
  remember?: string;
  /**
   * Moves items by dragging them with the pointer (never the native drag loop). The picked items
   * go together when one of them is dragged, and they dim while they move. Items with
   * `dropTarget` and the background take the drop: `onDrop(target, ids, copy)`, with `target`
   * null for the background and `copy` true while ⌥ is held. `canDrop` refuses a folder.
   */
  drag?: CollectionDrag;
  /**
   * The order, held by the caller instead of here, for a page that also sorts from a menu
   * (⋯ › Sort): the header sorts through `onSortChange` too. Null keeps the items' own order.
   */
  sort?: { key: string; descending: boolean } | null;
  onSortChange?: (sort: { key: string; descending: boolean } | null) => void;
  /**
   * The items arrive already in the order to draw them, sorted by the caller: a header click
   * still reports the order through `onSortChange` and marks its column, but nothing is sorted
   * here.
   */
  ordered?: boolean;
  /**
   * Told the ids in the order they are drawn and how many sit in a row (1 for the list), each
   * time either changes, so arrow keys can move through what the person sees.
   */
  onShownOrder?: (ids: string[], perRow: number) => void;
  /**
   * Scrolls the item with this id into view each time it changes to a new id, such as the one
   * the arrow keys just moved to: items out of view aren't drawn.
   */
  reveal?: string;
  /**
   * Makes the list or the `icons` grid a selectable grid for a screen reader: each item gets the
   * element id `collectionItemDomId(idBase, item.id)` and says whether it is picked. For an area
   * that keeps the focus itself, moves the selection with keys and names the current item with
   * `aria-activedescendant`.
   */
  idBase?: string;
  /**
   * Lets the person draw a box from empty space over `selectable` items: Shift adds them to the
   * selection, ⌘ (Ctrl) switches each one, the edges scroll and Escape drops the box. Told the
   * whole new selection once, as the box is let go, the item nearest the pointer last; told an
   * empty one for a plain press on empty space.
   */
  onBoxSelect?: (ids: string[]) => void;
  /**
   * The list's header lets the person choose its columns (its ⋯, or a right-click) and put them in
   * order (dragging a header, or ⌥⇧ and an arrow key). The name always shows, first. A column
   * marked `hidden` is offered but starts left out. Kept under `remember`.
   */
  chooseColumns?: boolean;
}) {
  const movable = drag !== undefined;
  const titles = useMemo(
    () => new Map(movable ? items.map((item) => [item.id, item.title] as const) : []),
    [movable, items],
  );
  const { listProps, itemProps } = useCollectionDrag(
    drag,
    selectedIds,
    (id) => titles.get(id) ?? id,
  );
  const dragItem = drag
    ? (item: CollectionItem) => itemProps(item.id, item.dropTarget === true)
    : undefined;
  const { box, boxRef } = useCollectionBox(selectedIds, onBoxSelect);
  const dragRef = listProps.ref;
  const regionRef = useCallback(
    (node: HTMLElement | null) => {
      dragRef?.(node);
      boxRef(node);
    },
    [dragRef, boxRef],
  );
  const hasActions = items.some(hasItemActions);
  const hasCreators = items.some((item) => item.creator !== undefined);
  const scope = [
    columnSetId ?? "",
    fields.join(","),
    categoryLabel,
    creatorLabel,
    columns?.map((column) => column.key).join(",") ?? "",
    sortResetKey,
  ].join(":");
  const [localSort, setLocalSort] = useState<{
    key: string;
    descending: boolean;
    scope: string;
  } | null>(null);
  const remembered = collectionMemory.useEntry(remember);
  const savedSort = remembered?.tableSort ?? null;
  const [localWidths, setLocalWidths] = useState<CollectionColumnWidths>({});
  const widths = remember ? (remembered?.widths ?? {}) : localWidths;
  const setWidths = (next: CollectionColumnWidths) => {
    if (remember)
      rememberCollection(remember, {
        widths: Object.keys(next).length ? next : undefined,
      });
    else setLocalWidths(next);
  };
  const controlled = onSortChange !== undefined;
  const heldSort = controlledSort ? { ...controlledSort, scope } : null;
  const sort = controlled ? heldSort : remember ? savedSort : localSort;
  const setSort = (
    next: { key: string; descending: boolean; scope: string } | null,
  ) => {
    if (controlled)
      onSortChange(next && { key: next.key, descending: next.descending });
    else if (remember)
      rememberCollection(remember, { tableSort: next ?? undefined });
    else setLocalSort(next);
  };
  const activeSort = sort?.scope === scope ? sort : null;
  if (!controlled && !remember && sort && sort.scope !== scope) setSort(null);
  const baseColumns: CollectionColumn[] = columns ?? [
    {
      key: "category",
      label: categoryLabel,
      render: (item) => item.category,
      sortValue: (item) => item.sortValues?.category ?? item.category,
    },
    ...(hasCreators
      ? [
          {
            key: "creator",
            label: creatorLabel,
            render: (item: CollectionItem) => (
              <CollectionCreator
                description={item.creatorDescription}
                className="max-w-48"
              >
                {item.creator || "Unknown"}
              </CollectionCreator>
            ),
            sortValue: (item: CollectionItem) => item.creator,
          },
        ]
      : []),
    {
      key: "updated",
      label: "Last activity",
      render: (item) => <span className="text-meta">{item.updated}</span>,
      sortValue: (item) =>
        item.updatedAt ? Date.parse(item.updatedAt) : undefined,
    },
  ];
  const extraColumns: CollectionColumn[] = fields.map((label) => ({
    key: `metadata:${label}`,
    label,
    render: (item) => (
      <OverflowFadeText full className="max-w-48">
        {String(item.metadata?.[label] ?? "—")}
      </OverflowFadeText>
    ),
    sortValue: (item) => item.sortValues?.[label] ?? item.metadata?.[label],
  }));
  const everyColumn = [
    ...baseColumns.filter((column) => column.key !== "updated"),
    ...extraColumns,
    ...baseColumns.filter(
      (column) => column.key === "updated" && showLastActivity,
    ),
  ];
  const nameColumn: CollectionColumn = {
    key: "name",
    label: "Name",
    render: (item) => item.title,
    sortValue: (item) => item.title,
  };
  const [localColumns, setLocalColumns] = useState<string[] | undefined>(undefined);
  const chosen = chooseColumns ? (remember ? remembered?.columns : localColumns) : undefined;
  const metadataColumns = chosen
    ? chosen.flatMap((key) => everyColumn.find((column) => column.key === key) ?? [])
    : everyColumn.filter((column) => !column.hidden);
  const selectedColumn = [nameColumn, ...everyColumn].find(
    (column) => column.key === activeSort?.key,
  );
  const sorted = useRef<{
    items: CollectionItem[];
    by: string;
    result: CollectionItem[];
  } | null>(null);
  const setColumns = (next: string[] | undefined) =>
    remember ? rememberCollection(remember, { columns: next }) : setLocalColumns(next);
  const resetColumns = () => {
    setColumns(undefined);
    setWidths({});
  };
  const sortBy =
    !ordered && activeSort && selectedColumn
      ? `${scope}\n${activeSort.key}\n${activeSort.descending}`
      : "";
  let orderedItems = items;
  if (sortBy && selectedColumn && activeSort) {
    const held = sorted.current;
    if (held && held.items === items && held.by === sortBy)
      orderedItems = held.result;
    else {
      const descending = activeSort.descending;
      orderedItems = [...items].sort((a, b) =>
        compareCollectionValues(
          selectedColumn.sortValue(a),
          selectedColumn.sortValue(b),
          descending,
        ),
      );
      sorted.current = { items, by: sortBy, result: orderedItems };
    }
  }
  const [gridPerRow, setGridPerRow] = useState(0);
  const perRow = view === "grid" ? gridPerRow : 1;
  const reportOrder = useRef(onShownOrder);
  reportOrder.current = onShownOrder;
  const reporting = onShownOrder !== undefined;
  const shownIds = useMemo(
    () => (reporting ? orderedItems.map((item) => item.id) : []),
    [reporting, orderedItems],
  );
  const shownKey = useMemo(() => shownIds.join("\u0000"), [shownIds]);
  const latestIds = useRef(shownIds);
  latestIds.current = shownIds;
  useLayoutEffect(() => {
    if (!reporting || !perRow) return;
    reportOrder.current?.(latestIds.current, perRow);
  }, [reporting, shownKey, perRow]);
  const region = (content: ReactNode) =>
    drag || box ? (
      <div
        {...listProps}
        ref={regionRef}
        className={cn("flex min-h-full min-w-0 flex-1 flex-col", box && "relative")}
      >
        {content}
        {box ? <CollectionBoxLayer box={box} /> : null}
      </div>
    ) : (
      content
    );
  const grid = (shown: CollectionItem[], first: boolean) =>
    gridLayout === "icons" ? (
      <CollectionIconGrid
        items={shown}
        zoom={zoom}
        selectedIds={selectedIds}
        onSelect={onSelect}
        dragItem={dragItem}
        reveal={reveal}
        onPerRow={first ? setGridPerRow : undefined}
        idBase={idBase}
        box={box}
      />
    ) : (
      <CollectionItemsGrid
        items={shown}
        hasCreators={hasCreators}
        creatorLabel={creatorLabel}
        layout={gridLayout}
        titleLines={cardTitleLines}
        selectedIds={selectedIds}
        onSelect={onSelect}
        dragItem={dragItem}
        reveal={reveal}
        onPerRow={first ? setGridPerRow : undefined}
        box={box}
      />
    );
  if (view === "grid") {
    const runs = groupRuns(orderedItems);
    if (!runs) return region(grid(orderedItems, true));
    return region(
      <div className="flex min-w-0 flex-col gap-4">
        {runs.map((run, index) => (
          <section key={`${run.title}:${index}`} aria-label={run.title} className="min-w-0">
            <SectionHeading as="h3" title={run.title} count={run.items.length} />
            {grid(run.items, index === 0)}
          </section>
        ))}
      </div>,
    );
  }
  return region(
    <CollectionItemsTable
      items={orderedItems}
      columns={[nameColumn, ...metadataColumns]}
      metadataColumns={metadataColumns}
      hasActions={hasActions}
      stickyActions={stickyActions}
      icons={listIcons}
      sort={activeSort}
      onSort={(next: CollectionSort | null) =>
        setSort(next && { ...next, scope })
      }
      selectedIds={selectedIds}
      onSelect={onSelect}
      dragItem={dragItem}
      widths={widths}
      onWidthsChange={setWidths}
      reveal={reveal}
      idBase={idBase}
      box={box}
      choice={
        chooseColumns
          ? {
              all: everyColumn,
              shown: metadataColumns.map((column) => column.key),
              onChange: setColumns,
              onReset: chosen || Object.keys(widths).length ? resetColumns : undefined,
            }
          : undefined
      }
    />,
  );
}
