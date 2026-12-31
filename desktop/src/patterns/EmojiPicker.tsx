import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { Star, type LucideIcon } from "lucide-react";

import { cn } from "../classNames";
import { Pressable } from "../controls/Pressable";
import { IconButton } from "../controls/IconButton";
import { Emoji } from "../display/Emoji";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../overlays/MenuItem";
import {
  PickerSearch,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "../overlays/Popover";

/** One emoji to pick: the character (or custom `ce:<id>`) and its name, with optional imageUrl for custom emoji. */
export type EmojiChoice = { emoji: string; name: string; imageUrl?: string };

/** A run of emoji under a heading, with the glyph its jump button wears. */
export type EmojiSection = {
  id: string;
  title: string;
  icon: LucideIcon;
  emojis: EmojiChoice[];
};

/** The skin tone emoji are offered in: the six choices as they read, and the one in use. */
export type EmojiSkinTones = {
  /** Each tone's name and the hand that shows it, the default first. */
  options: { label: string; sample: string }[];
  value: number;
  onChange(value: number): void;
};

/**
 * The emoji picker: a search on top, a row of jump buttons for its sections, then the emoji in a
 * grid under their headings, and the one under the pointer named along the bottom. It brings no
 * emoji of its own: the caller hands in its `sections` (empty while they load, when it shows
 * the spinner) and its `search`, and remembers what was picked. Shift-click picks without closing. Open it from its child (the trigger), or, with
 * `anchor`, from anything that sets `open`, such as a menu's "Add reaction". It opens at once: a
 * section's emoji are drawn only as it nears the view, in a space already their height, so the
 * jump buttons and scrolling land where they would.
 */
export function EmojiPicker(props: {
  /** The button that opens it. Leave it out to open the picker by `open` over `anchor`. */
  children?: ReactElement;
  /** Where it opens from when it has no trigger child. */
  anchor?: ReactNode;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  /** Empty while the emoji load: the spinner shows until they arrive. */
  sections: EmojiSection[];
  search(query: string): EmojiChoice[];
  onPick(emoji: string, keepOpen: boolean): void;
  skinTones?: EmojiSkinTones;
  isFavorite?(emoji: string): boolean;
  onToggleFavorite?(emoji: string): void;
  extraHeader?: ReactNode;
  extraPanel?: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = props.open ?? ownOpen;
  const change = (next: boolean) => {
    setOwnOpen(next);
    props.onOpenChange?.(next);
  };
  return (
    <Popover open={open} onOpenChange={change}>
      {props.children ? (
        <PopoverTrigger asChild>{props.children}</PopoverTrigger>
      ) : (
        <PopoverAnchor asChild>{props.anchor ?? <span />}</PopoverAnchor>
      )}
      <PopoverContent
        kind="flush"
        size="lg"
        side={props.side ?? "top"}
        align={props.align ?? "end"}
        aria-label="Emoji"
        collisionPadding={16}
      >
        {open ? (
          <EmojiPickerBody
            sections={props.sections}
            search={props.search}
            skinTones={props.skinTones}
            isFavorite={props.isFavorite}
            onToggleFavorite={props.onToggleFavorite}
            extraHeader={props.extraHeader}
            extraPanel={props.extraPanel}
            onPick={(emoji, keepOpen) => {
              props.onPick(emoji, keepOpen);
              if (!keepOpen) change(false);
            }}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function EmojiPickerBody(props: {
  sections: EmojiSection[];
  search(query: string): EmojiChoice[];
  skinTones?: EmojiSkinTones;
  isFavorite?(emoji: string): boolean;
  onToggleFavorite?(emoji: string): void;
  extraHeader?: ReactNode;
  extraPanel?: ReactNode;
  onPick(emoji: string, keepOpen: boolean): void;
}) {
  const [query, setQuery] = useState("");
  const [hovered, setHovered] = useState<EmojiChoice | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(8);
  useEffect(() => {
    const cells = grid.current?.querySelector<HTMLElement>("[data-emoji-grid]");
    if (!cells || typeof ResizeObserver !== "function") return;
    const read = () => {
      const tracks = getComputedStyle(cells).gridTemplateColumns;
      if (tracks && tracks !== "none") setColumns(tracks.split(" ").length);
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(cells);
    return () => observer.disconnect();
  }, [props.sections, Boolean(query.trim())]);
  const { search } = props;
  const results = useMemo(() => (query.trim() ? search(query) : null), [query, search]);
  const jump = (id: string) => {
    setQuery("");
    requestAnimationFrame(() =>
      grid.current
        ?.querySelector(`[data-emoji-section="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: "start" }),
    );
  };
  const cells = (emojis: EmojiChoice[]) => (
    <div
      data-emoji-grid=""
      className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(9),1fr))] justify-items-center gap-0.5"
    >
      {emojis.map((choice) => (
        <Pressable
          key={choice.emoji}
          type="button"
          wash="control"
          aria-label={choice.name}
          onPointerEnter={() => setHovered(choice)}
          onFocus={() => setHovered(choice)}
          onContextMenu={
            props.onToggleFavorite
              ? (event) => {
                  event.preventDefault();
                  props.onToggleFavorite?.(choice.emoji);
                }
              : undefined
          }
          onClick={(event) => props.onPick(choice.emoji, event.shiftKey)}
          className="grid size-9 place-items-center rounded-md text-display leading-none"
        >
          {choice.imageUrl ? (
            <img
              src={choice.imageUrl}
              alt={choice.name}
              className="size-6 object-contain"
              draggable={false}
            />
          ) : (
            <Emoji emoji={choice.emoji} />
          )}
        </Pressable>
      ))}
    </div>
  );
  const tone = props.skinTones;
  return (
    <div className="flex h-96 max-h-[var(--radix-popover-content-available-height)] min-h-0 flex-col">
      {props.extraHeader}
      {props.extraPanel ? (
        props.extraPanel
      ) : (
        <>
      <div className="flex min-w-0 items-center">
        <div className="min-w-0 flex-1">
          <PickerSearch
            autoFocus
            aria-label="Search emoji"
            placeholder="Search emoji"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key !== "Enter" ||
                event.repeat ||
                event.nativeEvent.isComposing ||
                event.keyCode === 229
              )
                return;
              const first = results?.[0];
              if (!first) return;
              event.preventDefault();
              props.onPick(first.emoji, event.shiftKey);
            }}
          />
        </div>
        {tone ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton label="Skin tone" size="sm" className="mr-2">
                <span aria-hidden="true" className="text-control leading-none">
                  {tone.options[tone.value] ? (
                    <Emoji emoji={tone.options[tone.value]!.sample} />
                  ) : null}
                </span>
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <MenuRadioGroup
                value={String(tone.value)}
                onValueChange={(value) => tone.onChange(Number(value))}
              >
                {tone.options.map((option, index) => (
                  <MenuRadioItem
                    key={option.label}
                    value={String(index)}
                    label={`${option.sample} ${option.label}`}
                  />
                ))}
              </MenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {props.sections.length && !results ? (
        <div
          className="flex shrink-0 items-center gap-0.5 overflow-x-auto overscroll-contain px-1 pt-1"
          role="toolbar"
          aria-label="Emoji sections"
        >
          {props.sections.map((section) => {
            const Icon = section.icon;
            return (
              <IconButton
                key={section.id}
                label={section.title}
                size="sm"
                onClick={() => jump(section.id)}
              >
                <Icon />
              </IconButton>
            );
          })}
        </div>
      ) : null}
      <div ref={grid} className="min-h-0 flex-1 overflow-y-auto px-1 pb-1">
        {!props.sections.length ? (
          <PaneLoading label="Emoji" />
        ) : results ? (
          results.length ? (
            <div className="pt-1">{cells(results)}</div>
          ) : (
            <Text as="p" size="meta" tone="muted" className="px-2 py-3">
              No emoji match
            </Text>
          )
        ) : (
          props.sections.map((section, index) => (
            <section key={section.id} data-emoji-section={section.id} aria-label={section.title}>
              <Text as="h3" size="caption" weight="medium" tone="muted" className="px-1 pt-2 pb-1">
                {section.title}
              </Text>
              <WhenNear root={grid} at={index < 2} count={section.emojis.length} columns={columns}>
                {() => cells(section.emojis)}
              </WhenNear>
            </section>
          ))
        )}
      </div>
      <div
        aria-hidden={!props.onToggleFavorite ? "true" : undefined}
        className={cn(
          "flex h-10 shrink-0 items-center gap-2 border-t border-charcoal-border px-3",
          !hovered && "invisible",
        )}
      >
        <span className="text-title leading-none">
          {hovered ? (
            hovered.imageUrl ? (
              <img src={hovered.imageUrl} alt="" className="size-5 object-contain" />
            ) : (
              <Emoji emoji={hovered.emoji} />
            )
          ) : null}
        </span>
        <OverflowFadeText className="min-w-0 flex-1 text-meta text-cream-muted">
          {hovered?.name ?? ""}
        </OverflowFadeText>
        {hovered && props.onToggleFavorite ? (
          <IconButton
            size="sm"
            label={props.isFavorite?.(hovered.emoji) ? "Remove favourite" : "Add favourite"}
            aria-pressed={Boolean(props.isFavorite?.(hovered.emoji))}
            onClick={() => props.onToggleFavorite?.(hovered.emoji)}
          >
            <Star className={props.isFavorite?.(hovered.emoji) ? "fill-current" : undefined} />
          </IconButton>
        ) : null}
      </div>
        </>
      )}
    </div>
  );
}

function WhenNear(props: {
  root: RefObject<HTMLDivElement | null>;
  at: boolean;
  count: number;
  columns: number;
  children(): ReactNode;
}) {
  const [near, setNear] = useState(props.at);
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (near || !place.current || typeof IntersectionObserver !== "function") {
      if (!near) setNear(true);
      return;
    }
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { root: props.root.current, rootMargin: "320px 0px" },
    );
    watcher.observe(place.current);
    return () => watcher.disconnect();
  }, [near, props.root]);
  if (near) return <>{props.children()}</>;
  const rows = Math.ceil(props.count / props.columns);
  return (
    <div
      ref={place}
      aria-hidden="true"
      style={{
        height: `calc(var(--spacing) * ${rows * 9 + Math.max(0, rows - 1) * 0.5})`,
      }}
    />
  );
}
