import * as React from "react";
import { cn } from "../../class_names";
import "./block_document.css";

/**
 * The page of a block document (Canvas), as opencanvas lays one out: one column of blocks in the
 * middle of the work, 756px wide with room at its sides, or 1098px with `wide` (the document's Full
 * width). It also gives the editor's text inside it (a Tiptap `EditorContent`) its look: headings,
 * lists and checklists, quotes, dividers, simple tables, columns of blocks, text colors and
 * highlights, comment marks, the placeholder of the empty block, other people's carets and the
 * line that shows where a dragged block lands. Wide blocks (a board, a database) may break out of the
 * column to the wide width. It is positioned, so `PeerBar`s inside it sit beside their blocks.
 * Only for a block document; Markdown documents (Docs) and read-only text (`Prose`) have their own.
 */
export const BlockDocument = React.forwardRef<
  HTMLDivElement,
  {
    wide?: boolean;
    appRoot?: boolean;
    children: React.ReactNode;
    /** Layout only. */
    className?: string;
    onMouseDown?: React.MouseEventHandler<HTMLDivElement>;
  }
>(function BlockDocument({ wide = false, appRoot = false, children, className, onMouseDown }, ref) {
  return (
    <div
      ref={ref}
      data-slot="block-document"
      data-wide={wide || undefined}
      data-app-root={appRoot || undefined}
      onMouseDown={onMouseDown}
      className={cn(
        "relative mx-auto flex w-full flex-col",
        appRoot
          ? "h-full min-h-0 max-w-none p-0"
          : cn(
              "px-14 pt-10 pb-40",
              wide ? "max-w-[calc(var(--spacing)*244+var(--spacing)*28)]" : "max-w-[calc(var(--spacing)*168+var(--spacing)*28)]",
            ),
        className,
      )}
    >
      {children}
    </div>
  );
});

/**
 * Where someone else is in a block document: a thin bar in their color down the left margin of the
 * block their caret is in, so a long page shows at a glance who works where. The document measures
 * `top` and `height` (in pixels from the `BlockDocument`'s top); `color` is their tone, the same as
 * their face's. It takes no pointer.
 */
export function PeerBar({ top, height, color }: { top: number; height: number; color: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="peer-bar"
      className="pointer-events-none absolute left-9 w-0.5 rounded-sm"
      style={{ top, height, background: color }}
    />
  );
}

/**
 * A block document's title over its blocks, as opencanvas's: its icon (`icon`, the canvas's own on its
 * colored tile, which opens its picker), then the title as one large line the person types into
 * (`children`, an element the caller makes editable), then `meta`, a quiet line about the document
 * (when it was edited, who is here).
 */
export function BlockDocumentHeader({
  icon,
  children,
  meta,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div data-slot="block-document-header" className="mb-4 grid gap-3 ps-0.5">
      {icon ? <div className="flex">{icon}</div> : null}
      {children}
      {meta ? <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-cream-muted">{meta}</div> : null}
    </div>
  );
}

/** The class a block document's title takes: the display role, bright, with no field look. */
export const blockDocumentTitleClass =
  "min-h-9 text-display font-semibold text-cream-bright outline-none empty:before:text-cream-muted empty:before:content-[attr(data-placeholder)]";
