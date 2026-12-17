import { Command as CommandPrimitive } from "cmdk";
import * as React from "react";

import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { useTouch } from "../lib/FormFactor";

/**
 * The palette itself, holding its input, list and rows: a column with no look of its own, since
 * the dialog around it is the panel. It takes cmdk's props (`shouldFilter`, `loop`, `value`). On a
 * touch screen it fills what holds it, top to bottom: a page of the stack, or a sheet the screen's
 * full height (a `page` dialog).
 */
const CommandPalette = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive>
>(({ className, ...props }, ref) => {
  const touch = useTouch();
  return (
    <CommandPrimitive
      ref={ref}
      data-touch={touch ? "" : undefined}
      className={cn("flex min-h-0 flex-col", touch && "h-full flex-1", className)}
      {...props}
    />
  );
});
CommandPalette.displayName = "CommandPalette";

/** A group of the palette's rows under its `heading`, drawn as the list's muted caption. */
const CommandPaletteGroup = CommandPrimitive.Group;

/** The palette's search box: the body role in the bright text, a muted placeholder, no frame. */
const CommandPaletteInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Input
    ref={ref}
    className={cn(
      "w-full bg-transparent text-body text-cream-bright outline-none placeholder:text-cream-muted",
      className,
    )}
    {...props}
  />
));
CommandPaletteInput.displayName = "CommandPaletteInput";

/**
 * One of the palette's type tabs (All, Chats, Docs…): 31.5px, the meta role, muted until hovered;
 * the picked one (`aria-selected`) takes the control wash and the bright text.
 */
function CommandPaletteTab({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof Pressable> & {
  ref?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <Pressable
      type="button"
      role="tab"
      className={cn(
        "h-7 rounded-(--ui-control-radius) px-(--ui-control-inset) text-meta text-cream-muted hover:text-cream",
        "aria-selected:bg-control-hover aria-selected:text-cream-bright",
        className,
      )}
      {...props}
    />
  );
}

/** The palette's list: it scrolls, and its group headings are muted captions. */
const CommandPaletteList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn(
      "overflow-y-auto",
      "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5",
      "[&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:leading-(--text-body--line-height)",
      "[&_[cmdk-group-heading]]:text-cream-muted",
      className,
    )}
    {...props}
  />
));
CommandPaletteList.displayName = "CommandPaletteList";

type CommandPaletteItemProps = React.ComponentPropsWithoutRef<
  typeof CommandPrimitive.Item
> & {
  /** A row with the words around its match under its title: it grows to fit both lines. */
  twoLines?: boolean;
  ref?: React.Ref<HTMLDivElement>;
};

/**
 * One row of the palette: 45px, the meta role, with the standard control corners; the row cmdk has picked takes
 * the control wash and the bright text.
 */
function CommandPaletteItem({
  className,
  twoLines,
  ref,
  ...props
}: CommandPaletteItemProps) {
  return (
    <CommandPrimitive.Item
      ref={ref}
      className={cn(
        "flex cursor-pointer items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) px-(--ui-control-inset)",
        "text-meta leading-(--text-body--line-height) text-cream",
        twoLines ? "min-h-13 py-2" : "h-10",
        "data-[selected=true]:bg-control-hover data-[selected=true]:text-cream-bright",
        className,
      )}
      {...props}
    />
  );
}

/** The part of a row's text that matches what was typed: a faint wash in the bright text. */
function CommandPaletteMatch({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <mark
      className={cn(
        "rounded-sm bg-[color-mix(in_srgb,var(--color-cream)_14%,transparent)] text-cream-bright",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The palette's results beside a preview of the highlighted one, as Raycast's and Spotlight's
 * are: the list (a `CommandPaletteList`) as the first child, then `preview`, its own column a
 * hairline seam apart, each scrolling on its own. A live page (a `PageStage`) fills the column edge
 * to edge, between its hairlines; a picture (`CommandPalettePreviewMedia`) sits at the list's own
 * inset; words and facts keep the wider margin. Without `preview` the list takes the width. Not
 * for a palette with nothing to preview, which holds its list alone. On a touch screen there is no
 * room beside the list, so the preview is left out and the list takes the width.
 */
function CommandPaletteSplit({
  preview,
  className,
  children,
}: {
  preview?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const shown = useTouch() ? null : preview;
  return (
    <div
      className={cn(
        "grid min-h-0 flex-auto",
        shown ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]",
        className,
      )}
    >
      {children}
      {shown ? (
        <aside
          aria-label="Preview"
          className="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto border-l border-charcoal-border px-6 py-5 has-[[data-page-stage]]:p-0 has-[[data-preview-media]]:px-2 has-[[data-preview-media]]:pt-1.5 has-[[data-preview-media]]:pb-2"
        >
          {shown}
        </aside>
      ) : null}
    </div>
  );
}

/**
 * The top of a palette preview: the result's own mark (a favicon, a face, an app's logo, a glyph)
 * before its title in the title role, with no line under it: a preview carries no subtext. What
 * follows is the caller's: a `PropertyList layout="info"` of facts, the words of a
 * message or file, a picture.
 */
function CommandPalettePreviewHeader({
  mark,
  title,
}: {
  mark?: React.ReactNode;
  title: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center gap-2.5 text-title font-semibold text-cream-bright">
        {mark ? (
          <span className="grid size-(--ui-icon) flex-none place-items-center overflow-hidden [&_img]:size-full [&_img]:object-contain">
            {mark}
          </span>
        ) : null}
        <span className="min-w-0 break-words">{title}</span>
      </div>
    </div>
  );
}

/**
 * The result itself, filling the whole preview: a page's picture, an image, a PDF, a video. A frame
 * on a quiet fill with a hairline edge and the card's corners, as tall as the preview; a picture
 * keeps its shape inside it. Leave it out when there is nothing to show rather than drawing an
 * empty frame.
 */
function CommandPalettePreviewMedia({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-preview-media=""
      className="relative grid min-h-0 w-full flex-1 place-items-center overflow-hidden rounded-xl bg-row-hover hairline-outline [&>img]:size-full [&>img]:object-contain">
      {children}
    </div>
  );
}

/** Words a preview quotes (a message, a file's matching lines), on a faint fill. */
function CommandPalettePreviewQuote({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-row-hover px-3 py-2.5 text-body leading-(--text-body--line-height) break-words whitespace-pre-wrap text-cream">
      {children}
    </div>
  );
}

/**
 * The palette's foot: the keys that act on the highlighted result (Open ↵, New tab ⌘↵), or the
 * prefixes that narrow the search while nothing is typed, as `Kbd` hints in the muted text, and
 * `end` at the other side (Actions ⇥).
 */
function CommandPaletteFoot({ children, end }: { children?: React.ReactNode; end?: React.ReactNode }) {
  return (
    <footer
      aria-hidden
      className="flex min-h-10 items-center gap-5 py-1 pr-4 pl-4 text-caption leading-(--text-body--line-height) text-cream-muted"
    >
      <div className="flex min-w-0 flex-1 items-center gap-5 overflow-hidden">{children}</div>
      {end ? <div className="flex flex-none items-center gap-5">{end}</div> : null}
    </footer>
  );
}

export {
  CommandPaletteFoot,
  CommandPalettePreviewHeader,
  CommandPalettePreviewMedia,
  CommandPalettePreviewQuote,
  CommandPaletteSplit,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandPalette,
  CommandPaletteGroup,
  CommandPaletteMatch,
  CommandPaletteTab,
};
export type { CommandPaletteItemProps };
export {CommandPaletteScopes,CommandPaletteLens,CommandPaletteDestinations} from "./CommandPaletteTools";
