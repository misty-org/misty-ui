import {
  forwardRef,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Columns3,
  LayoutGrid,
  List,
  type LucideIcon,
} from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { ActionBar, type ActionBarItem, type IconSource } from "../../layout/ActionBar";
import { PageHeader } from "../../layout/PageHeader";
import { Separator, ToolbarDivider } from "../../layout/Separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem, MenuSeparator } from "../../overlays/MenuItem";
import { cn } from "../../class_names";
import {
  CollectionColumnChooser,
  CollectionColumnsContext,
  CollectionHeadingSlotContext,
} from "./CollectionColumns";

type CollectionHeadingProps = {
  /**
   * The page's name, or a node that stands for it, such as a Space switcher menu. Left out, the
   * band is only the page's controls at its end, still closed by its hairline.
   */
  title?: ReactNode;
  /** The page's actions. They give way like any ActionBar once the title has faded. */
  actions?: ReadonlyArray<ActionBarItem>;
  /** Accessible name of the actions toolbar. Default "Page actions". */
  actionsLabel?: string;
  /** Always shown after the actions and never folds, such as the collection's search field. */
  end?: ReactNode;
};

/**
 * A collection page's top band: a PageHeader, as tall as every other page's bar and closed by the
 * same hairline. Inside a CollectionPage it draws in the band above the page's scroller, so it
 * spans the pane like every other page's bar and a scrollbar never narrows it. The title fades
 * first, then the actions give way; it never wraps. The title may be a node, such as a Space
 * switcher, with the same bar items beside it. Without a title it is only the page's controls at
 * its end, for a page the sidebar already names, under the same hairline. With nothing to show it
 * draws nothing, hairline included.
 *
 * ```tsx
 * <CollectionHeading title="Library" end={<CollectionSearch … />}
 *   actions={[{ id: "upload", icon: Upload, label: "Upload", priority: 2, onSelect: upload }]} />
 * ```
 */
export function CollectionHeading({ title, actions, actionsLabel, end }: CollectionHeadingProps) {
  const page = useContext(CollectionHeadingSlotContext);
  const shown = (title !== undefined && title !== null) || Boolean(actions?.length || end);
  const header = shown ? (
    <>
      <PageHeader title={title} actions={actions} actionsLabel={actionsLabel} end={end} />
      <Separator />
    </>
  ) : null;
  if (!page) return header;
  return page.slot ? createPortal(header, page.slot) : null;
}

export const CollectionSearch = forwardRef<HTMLInputElement, ComponentProps<typeof SearchField>>(
  ({ containerClassName, ...props }, ref) => (
    <SearchField ref={ref} containerClassName={cn("w-56", containerClassName)} {...props} />
  ),
);
CollectionSearch.displayName = "CollectionSearch";

/**
 * A collection's control row: its utilities (filter menu, column chooser, sort, refresh) and
 * actions (view toggle) at the end. It holds no section tabs: a collection's groups are stacked
 * shelves or headed groups on the page, and a page's sections are headed groups down the page,
 * never a row of chips. It is one ActionBar, so it never wraps.
 */
export function CollectionControls({
  actions,
  filterControl,
  utilities,
}: {
  /** Controls at the far end, after a divider, such as CollectionViewToggle. */
  actions?: ReactNode;
  /** The collection's filter menu, such as `useCollectionRefinement().control`. */
  filterControl?: ReactNode;
  /** More utilities beside the filter menu and column chooser. */
  utilities?: ReactNode;
}) {
  const columnContext = useContext(CollectionColumnsContext);
  const hasUtilities = Boolean(filterControl || utilities || columnContext?.schema);
  if (!hasUtilities && !actions) return null;
  const end = (
    <>
      {hasUtilities && (
        <div className="flex items-center gap-1">
          {filterControl}
          <CollectionColumnChooser />
          {utilities}
        </div>
      )}
      {hasUtilities && actions && <ToolbarDivider />}
      {actions}
    </>
  );
  return (
    <div className="min-w-0 shrink-0">
      <ActionBar label="Collection controls" items={[]} end={end} />
    </div>
  );
}

/** One way a collection can be drawn, for `CollectionViewToggle`'s `views`. */
export type CollectionViewChoice<T extends string = string> = {
  value: T;
  /** Its tooltip and accessible name ("Board view"). */
  label: string;
  icon: LucideIcon;
};

const gridAndList: ReadonlyArray<CollectionViewChoice> = [
  { value: "grid", label: "Grid view", icon: LayoutGrid },
  { value: "list", label: "List view", icon: List },
];

/**
 * The ways a collection can be drawn, as bare icon buttons, the open one pressed: no box around
 * them. By default grid and list; a page with more ways (a project's list, board, calendar and
 * timeline) hands in its own `views`, each with its glyph. A bar puts a ToolbarDivider's space
 * between them and its other controls. The board is another page rather than a way to draw this
 * one, so it is a separate button beside them (`onBoardView`).
 */
export function CollectionViewToggle<T extends string = "list" | "grid">({
  value,
  onChange,
  onBoardView,
  disabled = false,
  views,
}: {
  value: T;
  onChange: (value: T) => void;
  onBoardView?: () => void;
  disabled?: boolean;
  views?: ReadonlyArray<CollectionViewChoice<T>>;
}) {
  const choices = (views ?? gridAndList) as ReadonlyArray<CollectionViewChoice<T>>;
  return (
    <div role="group" aria-label="View layout" className="flex items-center gap-1">
      {choices.map(({ value: view, label, icon: Icon }) => (
        <IconButton
          key={view}
          label={label}
          aria-pressed={value === view}
          disabled={disabled}
          onClick={() => onChange(view)}
        >
          <Icon />
        </IconButton>
      ))}
      {onBoardView && (
        <IconButton label="Board view" disabled={disabled} onClick={onBoardView}>
          <Columns3 />
        </IconButton>
      )}
    </div>
  );
}

type CollectionSortOption<T extends string> = {
  value: T;
  label: string;
  icon: IconSource;
  /**
   * The words for its two directions, the one it starts in first ("A to Z", "Z to A"; "Newest
   * first", "Oldest first"); `asc` names the first. Picking another order puts the caller back on its
   * first direction. Leave it out for an order that has no direction, such as Recommended.
   */
  directions?: readonly [string, string];
};

/** Which way a collection's order runs: `asc` is an option's first direction ("A to Z", "Newest first"). */
export type CollectionSortDirection = "asc" | "desc";

/**
 * The order of a collection, as one sort icon whose menu checks the order in use, as Finder's and
 * Linear's do: what it is sorted by, then, for an order with `directions`, which way it runs, as a
 * second checked group under a separator ("A to Z", "Z to A"). Its tooltip names the order and its
 * direction ("Sort: Name, A to Z"), so the bar never spells it out.
 */
export function CollectionSortMenu<T extends string>({
  value,
  options,
  onChange,
  direction = "asc",
  onDirectionChange,
}: {
  value: T;
  options: readonly CollectionSortOption<T>[];
  onChange: (value: T) => void;
  direction?: CollectionSortDirection;
  onDirectionChange?: (direction: CollectionSortDirection) => void;
}) {
  const current = options.find((option) => option.value === value);
  const ways = onDirectionChange ? current?.directions : undefined;
  const way = ways ? ways[direction === "asc" ? 0 : 1] : undefined;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          label={current ? `Sort: ${current.label}${way ? `, ${way}` : ""}` : "Sort"}
        >
          <ArrowUpDown />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" data-misty-layer-portal>
        <MenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
          {options.map((option) => (
            <MenuRadioItem
              key={option.value}
              value={option.value}
              icon={option.icon}
              label={option.label}
            />
          ))}
        </MenuRadioGroup>
        {ways && onDirectionChange ? (
          <>
            <MenuSeparator />
            <MenuRadioGroup
              value={direction}
              onValueChange={(next) => onDirectionChange(next as CollectionSortDirection)}
            >
              <MenuRadioItem value="asc" icon={ArrowUp} label={ways[0]} />
              <MenuRadioItem value="desc" icon={ArrowDown} label={ways[1]} />
            </MenuRadioGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
