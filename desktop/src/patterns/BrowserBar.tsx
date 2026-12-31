import { Check } from "lucide-react";
import { useId, type ReactNode, type Ref } from "react";
import { Pressable } from "../controls/Pressable";
import { cn } from "../classNames";
import { reorderIds, usePointerReorder } from "../hooks/usePointerReorder";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { SidewaysScroll } from "../layout/SidewaysScroll";
import {
  tabGroupColorName,
  tabGroupColors,
  tabGroupTone,
  type TabGroupColor,
} from "../navigation/TabGroup";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../overlays/ContextMenu";
import { Tooltip } from "../overlays/Tooltip";

/** A site kept over the page as its icon alone. */
export interface BrowserFavorite {
  id: string;
  label: string;
  icon: ReactNode;
  /** The open page is this site. */
  current?: boolean;
  /** Its actions as menu rows, on a right-click. */
  menu?: ReactNode;
}

function WithMenu({ menu, label, children }: { menu?: ReactNode; label: string; children: ReactNode }) {
  if (!menu) return children;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent width="sm" aria-label={`${label} actions`}>
        {menu}
      </ContextMenuContent>
    </ContextMenu>
  );
}

/**
 * Where the open page lives, by its site alone. Pressing it opens the search panel over it, and
 * the page's own buttons sit inside its end.
 */
export function BrowserAddress({
  anchorRef,
  site,
  onOpen,
  children,
}: {
  anchorRef?: Ref<HTMLDivElement>;
  /** Empty while no page is open. */
  site: string;
  onOpen(): void;
  /** Site information and the browser menu. */
  children?: ReactNode;
}) {
  return (
    <div
      ref={anchorRef}
      data-browser-address=""
      className={cn(
        "flex h-(--ui-control-size) min-w-0 flex-1 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) bg-row-hover pl-(--ui-control-inset) pr-1 transition-colors hover:bg-control-hover",
      )}
    >
      <Pressable
        aria-label={site ? `Address, ${site}` : "Search or enter address"}
        aria-haspopup="dialog"
        data-empty={site ? undefined : ""}
        className="h-full min-w-0 flex-1 text-left text-control text-cream-bright data-[empty]:text-cream-muted"
        onClick={onOpen}
      >
        <OverflowFadeText>{site || "Search or enter URL"}</OverflowFadeText>
      </Pressable>
      {children ? (
        <div data-search-actions="" className="flex shrink-0 items-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The row between the Browser's address and its page, as Chrome's bookmarks bar: the person's
 * favorite sites as icons, and `end` (their pinned extensions) at the far end. Favorites drag to
 * reorder and scroll sideways when they don't fit. Leave the row out while it would be empty.
 *
 * ```tsx
 * <BrowserFavoritesBar favorites={favorites} onOpen={open} onMove={reorder} end={extensions} />
 * ```
 */
export function BrowserFavoritesBar({
  favorites,
  onOpen,
  onMove,
  end,
}: {
  favorites: readonly BrowserFavorite[];
  onOpen(id: string): void;
  onMove?(ids: string[]): void;
  /** Buttons that stay in reach at the row's end, such as pinned extensions. */
  end?: ReactNode;
}) {
  const ids = favorites.map((favorite) => favorite.id);
  const reorder = usePointerReorder({
    scope: useId(),
    axis: "x",
    getDrag: (id) => {
      const favorite = favorites.find((item) => item.id === id);
      return onMove && favorite ? { id, label: favorite.label } : null;
    },
    onDrop: (drag, target, after) => onMove?.(reorderIds(ids, [drag.id], target, after)),
    onKeyboardMove: (id, direction) => {
      const target = ids[ids.indexOf(id) + direction];
      if (target) onMove?.(reorderIds(ids, [id], target, direction === 1));
    },
  });
  return (
    <div
      data-browser-favorites=""
      className="flex min-w-0 flex-none items-center gap-(--ui-row-gap) px-(--ui-header-inset) pb-1"
    >
      {favorites.length ? (
        <SidewaysScroll fade className="min-w-0">
          <div
            {...reorder}
            role="toolbar"
            aria-label="Favorites"
            className="flex flex-none items-center gap-1"
          >
            {favorites.map((favorite) => (
              <WithMenu key={favorite.id} menu={favorite.menu} label={favorite.label}>
                <div
                  data-reorder-item={favorite.id}
                  data-reorder-handle={onMove ? "" : undefined}
                  className="flex-none"
                >
                  <Tooltip content={favorite.label} side="bottom">
                    <Pressable
                      wash="row"
                      selected={favorite.current}
                      aria-label={favorite.label}
                      aria-current={favorite.current ? "page" : undefined}
                      data-browser-favorite=""
                      className="grid size-(--ui-control-size) place-items-center rounded-(--ui-control-radius) aria-[current=page]:bg-row-active"
                      onClick={() => onOpen(favorite.id)}
                    >
                      {favorite.icon}
                    </Pressable>
                  </Tooltip>
                </div>
              </WithMenu>
            ))}
          </div>
        </SidewaysScroll>
      ) : null}
      {end ? <div className="ml-auto flex flex-none items-center gap-1">{end}</div> : null}
    </div>
  );
}

/** A row of every tab group color to pick one from, as round swatches. */
export function TabGroupSwatches({
  value,
  onChange,
}: {
  value: TabGroupColor;
  onChange(color: TabGroupColor): void;
}) {
  return (
    <div role="radiogroup" aria-label="Group color" className="flex justify-between">
      {tabGroupColors.map((color) => (
        <Pressable
          key={color}
          role="radio"
          aria-label={tabGroupColorName(color)}
          aria-checked={color === value}
          data-browser-swatch=""
          className="grid size-5 place-items-center rounded-full text-[var(--tone-group-ink)] [&_svg]:size-3 [&_svg]:stroke-[3]"
          style={{ backgroundColor: tabGroupTone(color) }}
          onClick={() => onChange(color)}
        >
          {color === value ? <Check aria-hidden /> : null}
        </Pressable>
      ))}
    </div>
  );
}
