import * as React from "react";
import { withAlternateClick } from "./alternate_click";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { popupSurfaceClass } from "../overlays/popup_styles";

/**
 * The bar of formatting buttons over text picked in a rich text editor (a task's description, a
 * comment), as Kaneo's and Notion's are: a popup with its own edge holding its `FormatButton`s in
 * one row, groups set apart by `FormatBarGap`. It never takes focus from the text: its buttons keep the
 * editor's selection. The editor places it (Tiptap's BubbleMenu); a page's own toolbar is an
 * `ActionBar`.
 */
export function FormatBar({
  label,
  children,
  className,
}: {
  /** What it formats, for screen readers: "Format text". */
  label: string;
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
}) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-slot="format-bar"
      onMouseDown={(event) => event.preventDefault()}
      className={cn(popupSurfaceClass, "flex items-center gap-(--ui-control-gap) p-1", className)}
    >
      {children}
    </div>
  );
}

/** The space between two groups of a FormatBar's buttons: no line, a step apart. */
export function FormatBarGap() {
  return <span aria-hidden className="w-1.5 shrink-0" />;
}

/**
 * One format in a FormatBar: a 27px icon button named by `label` (its tooltip, with `shortcut`),
 * pressed while the picked text already has the format.
 */
export function FormatButton({
  label,
  shortcut,
  pressed,
  onPress,
  onAlternatePress,
  children,
}: {
  label: string;
  shortcut?: string;
  pressed?: boolean;
  onPress(): void;
  onAlternatePress?(): void;
  /** The format's glyph. */
  children: React.ReactNode;
}) {
  return (
    <IconButton
      size="sm"
      label={label}
      shortcut={shortcut}
      aria-pressed={pressed}
      {...withAlternateClick(onPress, onAlternatePress)}
    >
      {children}
    </IconButton>
  );
}
