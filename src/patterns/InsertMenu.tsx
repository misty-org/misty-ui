import { ChevronRight, Search } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { Kbd } from "../display/Kbd";
import { OverflowFadeText } from "../layout/OverflowFadeText";

type Glyph = React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

const optionClass = (selected: boolean) =>
  cn(
    "cursor-pointer select-none rounded-md text-cream outline-none transition-colors",
    selected ? "bg-control-active text-cream-bright" : "hover:bg-control-hover",
  );

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

/**
 * What a block document's "/" menu holds, as opencanvas's insert menu lays it out: a heading, then
 * bands of choices one under another (`InsertGroup`s of `InsertTile`s, `InsertChip`s, `InsertRow`s or
 * `InsertCard`s) scrolling together, then `InsertFoot`'s key hints. It goes in a `Popover kind="flush"`
 * anchored at the caret (and the second step or a category's blocks in another beside it). Focus stays
 * in the text: every choice is an option highlighted by `selected`, pressed with the pointer, never
 * focused, and the editor moves the highlight with its keys. `label` names the list.
 */
export function InsertMenu({
  label,
  title,
  hint,
  children,
  foot,
}: {
  label: string;
  /** The heading over the bands ("What do you want to insert?"), left out while searching. */
  title?: string;
  /** A muted word at the heading's end ("Type to search"). */
  hint?: string;
  children: React.ReactNode;
  foot?: React.ReactNode;
}) {
  return (
    <div className="flex max-h-[min(calc(var(--spacing)*110),var(--radix-popover-content-available-height,100vh))] min-h-0 flex-col" onMouseDown={keepFocus}>
      <div role="listbox" aria-label={label} className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {title ? (
          <div className="flex items-center gap-2 px-2 pt-1 pb-2">
            <OverflowFadeText className="min-w-0 flex-1 text-control font-semibold text-cream-bright">{title}</OverflowFadeText>
            {hint ? <span className="shrink-0 text-meta text-cream-muted">{hint}</span> : null}
          </div>
        ) : null}
        <div className="grid gap-2">{children}</div>
      </div>
      {foot}
    </div>
  );
}

/**
 * One band of an `InsertMenu` under its muted heading (Quick insert, Recent, Start from a goal,
 * Explore, a category of search results), with its glyph when it has one and one quiet action at its
 * end (Clear), then what it holds: `layout` lays tiles in a row, chips in a wrapping line, cards two to
 * a row, or rows one under another.
 */
export function InsertGroup({
  title,
  icon: Icon,
  action,
  layout = "rows",
  children,
}: {
  title?: string;
  icon?: Glyph;
  action?: { label: string; onPress(): void };
  layout?: "tiles" | "chips" | "cards" | "rows";
  children: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={title} className="grid gap-1">
      {title ? (
        <div className="flex h-6 items-center gap-1.5 px-2 text-caption font-medium text-cream-muted">
          {Icon ? <Icon aria-hidden /> : null}
          <span className="min-w-0 flex-1">{title}</span>
          {action ? (
            <span
              aria-hidden="true"
              className="cursor-pointer rounded-sm px-1 hover:text-cream-bright"
              onMouseDown={(event) => {
                event.preventDefault();
                action.onPress();
              }}
            >
              {action.label}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        className={
          layout === "tiles"
            ? "grid grid-cols-5 gap-1"
            : layout === "chips"
              ? "flex flex-wrap gap-1 px-1"
              : layout === "cards"
                ? "grid grid-cols-2 gap-1"
                : "grid gap-0.5"
        }
      >
        {children}
      </div>
    </div>
  );
}

type OptionProps = {
  id?: string;
  selected: boolean;
  onPress(event: React.MouseEvent): void;
  /** The pointer moving over it (not merely the list moving under a still pointer). */
  onPoint?(): void;
};

const optionEvents = ({ id, selected, onPress, onPoint }: OptionProps) => ({
  id,
  role: "option" as const,
  "aria-selected": selected,
  onMouseDown: keepFocus,
  onClick: onPress,
  onMouseMove: onPoint,
});

/** A quick choice in a row of five: its glyph over its caption. */
export function InsertTile({ icon: Icon, label, ...option }: OptionProps & { icon: Glyph; label: string }) {
  return (
    <div {...optionEvents(option)} aria-label={label} className={cn(optionClass(option.selected), "grid justify-items-center gap-1 px-1 py-2")}>
      <Icon aria-hidden className="text-cream-muted" />
      <OverflowFadeText className="max-w-full text-caption">{label}</OverflowFadeText>
    </div>
  );
}

/** A short choice on one line, its glyph before its name (a recent block, a goal to search for). */
export function InsertChip({ icon: Icon, label, ...option }: OptionProps & { icon?: Glyph; label: string }) {
  return (
    <div {...optionEvents(option)} aria-label={label} className={cn(optionClass(option.selected), "inline-flex h-7 max-w-full items-center gap-1.5 bg-row-hover px-2.5 text-meta")}>
      {Icon ? <Icon aria-hidden className="text-cream-muted" /> : null}
      <OverflowFadeText>{label}</OverflowFadeText>
    </div>
  );
}

/**
 * One block to insert, or a category to open: its glyph, its name (with the typed part marked) over
 * one muted line, and at its end `end` (the block's variants, its markdown shortcut as a `Kbd`, a
 * count) and, with `more`, a chevron saying it opens a further step. `open` keeps its wash while the
 * step it opened shows beside the menu.
 */
export function InsertRow({
  icon: Icon,
  title,
  line,
  end,
  more,
  open,
  label,
  ...option
}: OptionProps & {
  icon: Glyph;
  title: React.ReactNode;
  line?: React.ReactNode;
  end?: React.ReactNode;
  more?: React.ReactNode;
  open?: boolean;
  label: string;
}) {
  return (
    <div
      {...optionEvents(option)}
      aria-label={label}
      className={cn(optionClass(option.selected || Boolean(open)), "flex min-h-10 items-center gap-2.5 px-2 py-1")}
    >
      <Icon aria-hidden className="shrink-0 text-cream-muted" />
      <span className="grid min-w-0 flex-1">
        <OverflowFadeText className="text-control font-medium">{title}</OverflowFadeText>
        {line ? <OverflowFadeText className="text-meta text-cream-muted">{line}</OverflowFadeText> : null}
      </span>
      {end ? <span className="flex shrink-0 items-center gap-1 text-meta text-cream-muted">{end}</span> : null}
      {more !== undefined ? (
        <span className="flex shrink-0 items-center gap-0.5 text-meta text-cream-muted">
          {more}
          <ChevronRight aria-hidden className="size-(--ui-icon-detail)" />
        </span>
      ) : null}
    </div>
  );
}

/** A variant of a block as a card, two to a row: a small drawing of it (`picture`), its name and a line. */
export function InsertCard({
  picture,
  icon: Icon,
  title,
  line,
  ...option
}: OptionProps & { picture: React.ReactNode; icon?: Glyph; title: string; line?: string }) {
  return (
    <div {...optionEvents(option)} aria-label={title} className={cn(optionClass(option.selected), "grid gap-1.5 p-2")}>
      <div className="grid h-16 place-items-center rounded-md bg-row-hover text-cream-muted">{picture}</div>
      <span className="flex min-w-0 items-center gap-1.5 text-meta font-medium">
        {Icon ? <Icon aria-hidden className="text-cream-muted" /> : null}
        <OverflowFadeText>{title}</OverflowFadeText>
      </span>
      {line ? <OverflowFadeText className="text-caption text-cream-muted">{line}</OverflowFadeText> : null}
    </div>
  );
}

/**
 * The few kinds of a block, inline at an `InsertRow`'s end (Heading H1, H2, H3; a list's three
 * kinds; a callout's styles): picking one sets the kind the row inserts, without inserting it. Each
 * is its short text (`text`) or its glyph, named by `label`.
 */
export function InsertVariants({
  items,
  value,
  onPick,
}: {
  items: { id: string; label: string; text?: string; icon?: Glyph }[];
  value?: string;
  onPick(id: string): void;
}) {
  return (
    <span aria-hidden="true" className="flex items-center gap-0.5 rounded-md bg-row-hover p-0.5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <span
            key={item.id}
            aria-label={item.label}
            className={cn(
              "grid h-6 min-w-6 cursor-pointer place-items-center rounded-sm px-1 text-caption",
              item.id === value ? "bg-control-active text-cream-bright" : "text-cream-muted hover:text-cream-bright",
            )}
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onPick(item.id);
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {item.text ?? (Icon ? <Icon aria-hidden /> : item.label)}
          </span>
        );
      })}
    </span>
  );
}

/** The menu's heading while a step or a category shows beside it: its back control, glyph, title and a muted line. */
export function InsertStepHead({
  icon: Icon,
  title,
  line,
  onBack,
}: {
  icon?: Glyph;
  title: string;
  line?: string;
  onBack?(): void;
}) {
  return (
    <div className="flex items-center gap-2 px-2 pt-1 pb-1">
      {onBack ? (
        <span
          aria-hidden="true"
          className="grid size-6 cursor-pointer place-items-center rounded-sm text-cream-muted hover:bg-control-hover hover:text-cream-bright [&>svg]:rotate-180"
          onMouseDown={(event) => {
            event.preventDefault();
            onBack();
          }}
        >
          <ChevronRight className="size-(--ui-icon-compact)" />
        </span>
      ) : Icon ? (
        <Icon aria-hidden className="text-cream-muted" />
      ) : null}
      <OverflowFadeText className="min-w-0 text-control font-semibold text-cream-bright">{title}</OverflowFadeText>
      {line ? <OverflowFadeText className="min-w-0 text-meta text-cream-muted">{line}</OverflowFadeText> : null}
    </div>
  );
}

/** Nothing matched what was typed after "/": one muted line with the search glyph. */
export function InsertEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-2 py-2 text-control text-cream-muted">
      <Search aria-hidden />
      <OverflowFadeText>{children}</OverflowFadeText>
    </div>
  );
}

/** A quiet note under a step's cards, such as what a database's first view means. */
export function InsertNote({ children }: { children: React.ReactNode }) {
  return <p className="px-2 pb-1 text-caption text-cream-muted">{children}</p>;
}

/**
 * The keys that work on the highlighted choice, along the menu's foot under a hairline: each a `Kbd`
 * or two, then the words for what they do ("↵ insert Heading 2", "esc close").
 */
export function InsertFoot({ hints }: { hints: { keys: string[]; words: string }[] }) {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-charcoal-border px-3 py-2 text-caption text-cream-muted">
      {hints.map((hint) => (
        <span key={hint.keys.join("") + hint.words} className="inline-flex items-center gap-1">
          {hint.keys.map((key) => (
            <Kbd key={key} size="micro">
              {key}
            </Kbd>
          ))}
          <span>{hint.words}</span>
        </span>
      ))}
    </div>
  );
}
