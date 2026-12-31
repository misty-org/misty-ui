import type { ReactNode } from "react";
import { itemToneClass, type ItemTone } from "@misty-ui/shared/icons/itemTones";

export type CollectionItem = {
  id: string;
  title: string;
  /**
   * The item's type glyph. Grid cards show it; list rows start with their text and leave it out.
   */
  icon?: ReactNode;
  /** Glyph color for the item type; omit for artwork that brings its own colors. */
  tone?: ItemTone;
  preview?: ReactNode;
  category: string;
  updated: string;
  updatedAt?: string;
  metadata?: Record<string, string | number | undefined>;
  sortValues?: Record<string, string | number | undefined>;
  creator?: string;
  creatorDescription?: string;
  onOpen: () => void;
  /** Called on pointer hover or keyboard focus so callers can warm editors or prefetch content. */
  onPrepare?: () => void;
  /** Whether modifier-click can select this item for a bulk action. */
  selectable?: boolean;
  /**
   * The item's actions as menu rows (MenuItem, MenuCheckItem, MenuSubmenu…). They open from the
   * ⋯ at the row's or card's right end on hover and from a right-click anywhere on it, so an item
   * has its actions in one place. A function is called only while a menu is open, so a long
   * collection builds no menu rows until one is used.
   */
  menu?: ReactNode | (() => ReactNode);
  /** The ⋯ button's name and tooltip. Defaults to "Actions for {title}". */
  menuLabel?: string;
  /** Called as either menu opens, before its rows are used, e.g. to point a selection at it. */
  onMenuOpen?: () => void;
  marker?: ReactNode;
  /**
   * Small marks about the item right after its name, in the list and on a card, such as its
   * Finder tags (`TagDots`). Its state still goes at the end.
   */
  marks?: ReactNode;
  /**
   * The heading the item sits under in a grid, such as the month a photo was taken ("November
   * 2026"). Items in a row that share it sit under one heading, in the order they are given, so
   * the caller orders them (and passes `ordered`). The list view ignores it: its rows follow the
   * table's own sort.
   */
  group?: string;
  /**
   * Why a search found the item, such as the words around a match inside it: shown muted after its
   * name in the list, on the same line, fading at its end, so rows keep one height. `snippetAt`
   * leads it, such as the moment in a recording ("1:23").
   */
  snippet?: string;
  /**
   * Pictures across the item, such as frames through a video: an icon tile shows the one under the
   * pointer in place of its preview as the pointer moves across it, and its preview again when it
   * leaves. Leave it out for anything with no frames.
   */
  frames?: string[];
  snippetAt?: string;
  /**
   * A folder: with CollectionItems' `drag`, dragged items may be dropped on it. Leave it out for
   * anything that can't hold other items.
   */
  dropTarget?: boolean;
};

/** The icon slot's glyph color: the item's tone, or the muted default. */
export function collectionIconTone(item: Pick<CollectionItem, "tone">) {
  return item.tone ? itemToneClass(item.tone) : "text-cream-muted";
}

/** Whether the item has a menu of actions. */
export function hasItemActions(item: CollectionItem) {
  return item.menu !== undefined && item.menu !== null && item.menu !== false;
}

/** The ⋯ name for an item's menu. */
export function itemMenuLabel(item: CollectionItem) {
  return item.menuLabel ?? `Actions for ${item.title}`;
}

/** Calls the item's open hook as one of its menus opens. */
export function itemMenuOpened(item: CollectionItem) {
  return (open: boolean) => {
    if (open) item.onMenuOpen?.();
  };
}

export type CollectionColumn = {
  key: string;
  label: string;
  render: (item: CollectionItem) => ReactNode;
  sortValue: (item: CollectionItem) => string | number | undefined;
  /** Left out until the person chooses it (CollectionItems' `chooseColumns`). */
  hidden?: boolean;
};

export function compareCollectionValues(
  a: string | number | undefined,
  b: string | number | undefined,
  descending: boolean,
) {
  const missing = (value: typeof a) =>
    value === undefined ||
    value === "" ||
    value === "—" ||
    (typeof value === "number" && !Number.isFinite(value));
  if (missing(a)) return missing(b) ? 0 : 1;
  if (missing(b)) return -1;
  const comparison =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), undefined, {
          numeric: true,
          sensitivity: "base",
        });
  return descending ? -comparison : comparison;
}

/**
 * The element id of one item drawn by CollectionItems with `idBase`, for `aria-activedescendant`
 * on the focused area around it. An item's own id may hold spaces, which an element id can't.
 */
export function collectionItemDomId(base: string, id: string) {
  return `${base}-${id.replace(/[^A-Za-z0-9_-]/g, (letter) => `.${letter.charCodeAt(0).toString(16)}.`)}`;
}
