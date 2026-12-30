import { FoldChevron } from "../overlays/MenuChevron";
import { RowControls } from "../controls/RowContext";
import { useRef, type CSSProperties, type KeyboardEventHandler, type ReactNode } from "react";
import { cn } from "../class_names";
import { useTouch } from "../lib/FormFactor";
import { Pressable } from "../controls/Pressable";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { RowActions, type RowActionsProps } from "../overlays/RowActions";
import { RowItem } from "./RowItem";
import { Text } from "./Text";
import { remCss } from "../lib/ui_scale";
import { usePressFeedback } from "../touch/press";

/**
 * The name's color, where it carries meaning: what Git says of the file (new, changed, gone), or
 * a folder that is a repository of its own.
 */
export type TreeRowTone = "added" | "modified" | "removed" | "repository";

const toneClass: Record<TreeRowTone, string> = {
  added: "text-state-done",
  modified: "text-state-waiting",
  removed: "text-state-failed",
  repository: "text-state-working",
};

export interface TreeRowProps {
  /** The item's name, the first thing on the row. It fades when long. */
  label: string;
  /** The whole text for the name's tooltip when it fades, such as the path. */
  full?: string;
  /** How deep the item sits: each level indents the row by 18px. */
  depth?: number;
  /** Set for an item that opens and closes, such as a folder: its `aria-expanded`. */
  expanded?: boolean;
  /** Draws a chevron before the name that turns as `expanded` changes. */
  chevron?: boolean;
  /** The 18px mark before the name, such as the file's icon. */
  icon?: ReactNode;
  /** A control before the row's opener, such as a checkbox. */
  leading?: ReactNode;
  /** Muted text after the name, such as the folder a file is in. */
  detail?: string;
  /** The item's state at the end of the row: a spinner, a count, Git's letter. */
  end?: ReactNode;
  selected?: boolean;
  /** Faded, for an item Git ignores. */
  dimmed?: boolean;
  tone?: TreeRowTone;
  pressed?: boolean;
  onOpen(event: React.MouseEvent<HTMLButtonElement>): void;
  /** Keys for the tree item's opener, separate from its actions and nested rows. */
  onOpenKeyDown?: KeyboardEventHandler<HTMLButtonElement>;
  /** The opener's accessible name when it should say more than the name. */
  openLabel?: string;
  /** The row's actions as menu rows: a ⋯ at its end and the same menu on a right-click. */
  menu?: ReactNode;
  /** The ⋯'s name and tooltip. Defaults to "Actions for {label}". */
  menuLabel?: string;
  menuWidth?: RowActionsProps["width"];
  /** Told as either menu opens or closes, so the actions know which row they are for. */
  onMenuOpenChange?(open: boolean): void;
  /** `li` inside a list. */
  as?: "div" | "li";
  /** For a virtual list's placement. */
  style?: CSSProperties;
}

/** How far each nested tree level indents past the shared row inset. */
const levelIndent = 16;

/**
 * One row of a tree (files, changes): indented by depth on the shared `RowItem` geometry, with an
 * optional chevron and icon, the name first, the state at the end, and one ⋯ that opens the same
 * menu as a right-click.
 *
 * ```tsx
 * <TreeRow label="src" depth={1} expanded={open} chevron onOpen={toggle}
 *   end={<Text size="meta" tone="muted">4</Text>} menu={<FolderMenuRows />} />
 * ```
 */
export function TreeRow(props: TreeRowProps) {
  const touch = useTouch();
  const rowRef = useRef<HTMLDivElement & HTMLLIElement>(null);
  usePressFeedback(rowRef, { kind: "row" });
  const depth = props.depth ?? 0;
  const Wrapper = props.as ?? "div";
  const marginIndent = depth ? remCss(depth * levelIndent) : undefined;
  return (
    <Wrapper className="relative flex flex-col" style={props.style}>
      {depth > 0
        ? Array.from({ length: depth }, (_, level) => (
            <span
              key={level}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-px bg-[color-mix(in_srgb,var(--misty-theme-text)_11%,transparent)]"
              style={{
                insetInlineStart: `calc(var(--ui-row-inset) + ${remCss(level * levelIndent + 7)})`,
              }}
            />
          ))
        : null}
      <RowItem
        ref={rowRef}
        slotName="tree-row"
        hover="control"
        selected={props.selected}
        touchRow={touch}
        style={marginIndent ? { marginInlineStart: marginIndent } : undefined}
      >
        {props.leading}
        <Pressable
          className={cn(
            "flex h-full min-w-0 flex-1 items-center gap-(--ui-row-gap)",
            props.dimmed && "opacity-50",
          )}
          aria-pressed={props.pressed}
          aria-expanded={props.expanded}
          aria-label={props.openLabel}
          onClick={props.onOpen}
          onKeyDown={props.onOpenKeyDown}
        >
          {props.chevron ? (
            <FoldChevron open={Boolean(props.expanded)} />
          ) : null}
          {props.icon ? (
            <span aria-hidden className="flex size-4 flex-none items-center [&>svg]:size-4">
              {props.icon}
            </span>
          ) : null}
          <OverflowFadeText
            data-tone={props.tone}
            className={cn("min-w-0 text-control", props.tone && toneClass[props.tone])}
            full={props.full ?? true}
          >
            {props.label}
          </OverflowFadeText>
          {props.detail ? (
            <Text size="meta" tone="muted" className="min-w-0 flex-1">
              {props.detail}
            </Text>
          ) : (
            <span className="flex-1" />
          )}
        </Pressable>
        <RowControls>{props.end}</RowControls>
        {props.menu ? (
          <RowActions
            label={props.menuLabel ?? `Actions for ${props.label}`}
            width={props.menuWidth}
            onOpenChange={props.onMenuOpenChange}
          >
            {props.menu}
          </RowActions>
        ) : null}
      </RowItem>
    </Wrapper>
  );
}
