import {
  useLayoutEffect,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Pressable } from "../../controls/Pressable";
import { Card } from "../../display/Card";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Tooltip } from "../../overlays/Tooltip";
import { cn } from "../../class_names";
import { CollectionItemActions } from "./CollectionItemActions";
import { useBoxPicked, type CollectionBox } from "./collection_box";
import type { CollectionDragItemProps } from "./collection_drag";
import {
  autoFillCount,
  childStride,
  useCollectionStep,
  useRevealItem,
  useVirtualItems,
} from "./collection_virtual";
import {
  collectionIconTone,
  hasItemActions,
  type CollectionItem,
} from "./collection_item_types";

/** A card's narrowest width, in steps of the spacing scale. */
const cardSteps = 45;
const stageTracks = `repeat(auto-fill, minmax(min(100%, calc(var(--spacing) * ${cardSteps})), 1fr))`;

function CollectionGrid({
  children,
  ref,
  style,
}: {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  style?: CSSProperties;
}) {
  return (
    <div
      ref={ref}
      style={style}
      className="grid grid-cols-[repeat(auto-fill,minmax(min(--spacing(45),100%),1fr))] gap-3"
    >
      {children}
    </div>
  );
}

/**
 * A card's title: one line (or two with `lines={2}`) that fades at its end only when it doesn't
 * fit, never an ellipsis.
 */
export function CollectionCardTitle({
  title,
  lines = 1,
}: {
  title: string;
  lines?: 1 | 2;
}) {
  return (
    <OverflowFadeText
      full
      lines={lines}
      className="flex-1 text-control font-medium text-cream"
    >
      {title}
    </OverflowFadeText>
  );
}

/**
 * Who made an item. The longer attribution (added, contributed, uploaded by) shows in a tooltip;
 * without one, the name itself shows there when it has faded.
 */
export function CollectionCreator({
  children,
  description,
  className,
}: {
  children: string;
  description?: string;
  className?: string;
}) {
  if (!description)
    return (
      <OverflowFadeText full className={className}>
        {children}
      </OverflowFadeText>
    );
  return (
    <Tooltip content={description}>
      <OverflowFadeText className={className}>{children}</OverflowFadeText>
    </Tooltip>
  );
}

export function CollectionCardMetadata({
  category,
  updated,
  creator,
  creatorDescription,
  creatorLabel = "Created by",
}: {
  category: string;
  updated: string;
  creator?: string;
  creatorDescription?: string;
  creatorLabel?: string;
}) {
  return (
    <span className="mt-3 flex min-w-0 flex-col gap-1 text-meta font-normal text-cream-muted">
      <span className="flex min-w-0 items-center justify-between gap-3">
        <OverflowFadeText full className="flex-1">
          {category}
        </OverflowFadeText>
        <span className="shrink-0 whitespace-nowrap">{updated}</span>
      </span>
      {creator && (
        <CollectionCreator description={creatorDescription}>
          {`${creatorLabel} ${creator}`}
        </CollectionCreator>
      )}
    </span>
  );
}

const cardClass = cn(
  "group/row relative min-w-0 gap-0 p-0",
  "hover:bg-charcoal-hover has-[:focus-visible]:bg-charcoal-hover",
  "data-[selected]:bg-charcoal-active",
);

export function CollectionItemsGrid({
  items,
  hasCreators,
  creatorLabel,
  layout = "preview",
  titleLines = 1,
  selectedIds = [],
  onSelect,
  dragItem,
  reveal,
  onPerRow,
  box,
}: {
  items: CollectionItem[];
  hasCreators: boolean;
  creatorLabel: string;
  layout?: "preview" | "compact" | "stage";
  /** How many lines a compact card's title may take. */
  titleLines?: 1 | 2;
  selectedIds?: string[];
  onSelect?: (event: MouseEvent, id: string, onOpen: () => void) => void;
  /** What each card carries to be dragged (CollectionItems' `drag`). */
  dragItem?: (item: CollectionItem) => CollectionDragItemProps | undefined;
  /** Scrolls this item's card into view whenever it changes to a new id. */
  reveal?: string;
  /** Told how many cards sit in a row, as it changes. */
  onPerRow?: (perRow: number) => void;
  /** The box that picks items by drawing over them (CollectionItems' `onBoxSelect`). */
  box?: CollectionBox;
}) {
  const stage = layout === "stage";
  const step = useCollectionStep();
  // Preserve the fixed 126px stage image. Only the card chrome, type and
  // gap between rows follow the host's density.
  const estimatedHeight = stage
    ? 126 + (18 + (titleLines - 1) * 4.5) * step
    : (layout === "compact" ? (hasCreators ? 34 : 28.5) : 67) * step;
  const virtual = useVirtualItems({
    count: items.length,
    estimate: estimatedHeight,
    syncWidth: stage,
    perRow: (width, element) => autoFillCount(width, element, cardSteps),
    measure: childStride,
  });
  useRevealItem(reveal, items, virtual.reveal, virtual.ready);
  const isPicked = useBoxPicked(box, { items, at: virtual.at }, selectedIds);
  const perRow = virtual.perRow;
  useLayoutEffect(() => {
    if (perRow) onPerRow?.(perRow);
  }, [perRow, onPerRow]);
  return (
    <CollectionGrid
      ref={virtual.ref}
      style={{
        gridTemplateColumns: stage
          ? stageTracks
          : perRow
            ? `repeat(${perRow}, minmax(0, 1fr))`
            : undefined,
        paddingTop: virtual.before || undefined,
        paddingBottom: virtual.after || undefined,
      }}
    >
      {items.slice(virtual.start, virtual.end).map((item, index) => {
        const open = (event: MouseEvent) => {
          if (item.selectable && onSelect)
            onSelect(event, item.id, item.onOpen);
          else item.onOpen();
        };
        const actions = hasItemActions(item);
        const metadata = (
          <CollectionCardMetadata
            category={item.category}
            updated={item.updated}
            creator={hasCreators ? item.creator || "Unknown" : undefined}
            creatorDescription={item.creatorDescription}
            creatorLabel={creatorLabel}
          />
        );
        return (
          <Card
            {...dragItem?.(item)}
            key={item.id}
            data-collection-item=""
            data-selected={isPicked(item, virtual.start + index) || undefined}
            className={cardClass}
            onPointerEnter={item.onPrepare}
            onFocus={item.onPrepare}
          >
            {layout === "stage" ? (
              <Pressable
                aria-label={item.title}
                className="flex w-full flex-col overflow-hidden rounded-[inherit] p-0 text-left"
                onClick={open}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid h-[126px] w-full shrink-0 place-items-center overflow-hidden border-b border-charcoal-border bg-charcoal-bg",
                    collectionIconTone(item),
                    item.preview
                      ? "[&>img]:size-full [&>img]:object-cover"
                      : "[&_img]:size-10 [&_img]:object-contain [&_svg]:size-10",
                  )}
                >
                  {item.preview ?? item.icon}
                </span>
                <span className="flex min-w-0 items-center gap-2.5 p-3">
                  {item.icon ? (
                    <span aria-hidden="true" className="flex shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <CollectionCardTitle title={item.title} lines={titleLines} />
                      {item.marks ? (
                        <span className="flex shrink-0 items-center">
                          {item.marks}
                        </span>
                      ) : null}
                      {item.marker}
                    </span>
                    <span className="flex min-w-0 items-center justify-between gap-2 text-caption font-normal text-cream-muted">
                      {hasCreators ? (
                        <CollectionCreator
                          description={item.creatorDescription}
                          className="min-w-0 flex-1"
                        >
                          {item.creator || "Unknown"}
                        </CollectionCreator>
                      ) : (
                        <OverflowFadeText full className="min-w-0 flex-1">
                          {item.category}
                        </OverflowFadeText>
                      )}
                      <span className="shrink-0 whitespace-nowrap">{item.updated}</span>
                    </span>
                  </span>
                </span>
              </Pressable>
            ) : layout === "compact" ? (
              <Pressable
                aria-label={item.title}
                className="flex w-full flex-1 flex-col p-4"
                onClick={open}
              >
                <span
                  className={cn(
                    "flex min-h-10 min-w-0 items-center gap-3",
                    actions && "pr-8",
                  )}
                >
                  {item.icon ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-8 shrink-0 place-items-center",
                        "[&_img]:size-8 [&_img]:object-contain [&_svg]:size-6",
                        collectionIconTone(item),
                      )}
                    >
                      {item.icon}
                    </span>
                  ) : null}
                  <CollectionCardTitle title={item.title} lines={titleLines} />
                  {item.marks ? (
                    <span className="flex shrink-0 items-center">
                      {item.marks}
                    </span>
                  ) : null}
                  {item.marker}
                </span>
                {metadata}
              </Pressable>
            ) : (
              <Pressable
                aria-label={item.title}
                className="flex h-64 w-full flex-col p-4"
                onClick={open}
              >
                <span
                  className={cn(
                    "flex h-8 min-w-0 items-center gap-2",
                    actions && "pr-8",
                  )}
                >
                  <CollectionCardTitle title={item.title} />
                  {item.marks ? (
                    <span className="flex shrink-0 items-center">
                      {item.marks}
                    </span>
                  ) : null}
                  {item.marker}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid min-h-0 flex-1 place-items-center overflow-hidden rounded-lg",
                    collectionIconTone(item),
                    item.preview
                      ? "[&>img]:size-full [&>img]:object-cover"
                      : "[&_img]:size-10 [&_img]:object-contain [&_svg]:size-10",
                  )}
                >
                  {item.preview ?? item.icon}
                </span>
                {metadata}
              </Pressable>
            )}
            {actions ? (
              <div
                className={cn(
                  "absolute grid place-items-center",
                  layout === "stage"
                    ? "right-2 top-2 rounded-md transition-colors group-hover/row:bg-charcoal-bg/75 group-hover/row:backdrop-blur-xs group-focus-within/row:bg-charcoal-bg/75 group-focus-within/row:backdrop-blur-xs has-[[data-state=open]]:bg-charcoal-bg/75 has-[[data-state=open]]:backdrop-blur-xs has-[[data-context-open]]:bg-charcoal-bg/75 has-[[data-context-open]]:backdrop-blur-xs"
                    : layout === "compact"
                      ? "right-3 top-4 h-10"
                      : "right-3 top-4 h-8",
                )}
              >
                <CollectionItemActions item={item} />
              </div>
            ) : null}
          </Card>
        );
      })}
    </CollectionGrid>
  );
}
