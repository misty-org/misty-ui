import type { LucideIcon } from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { Surface } from "../display/Surface";
import { Separator } from "./Separator";

/** One button of a `Toolkit`: a tool's glyph, named with its shortcut in Misty's tooltip. */
export interface ToolkitTool {
  id: string;
  /** Its accessible name and tooltip, such as "Changes". */
  label: string;
  icon: LucideIcon;
  /** The command's shortcut, shown in the tooltip while shortcut hints are on. */
  shortcut?: string;
  /** While what it opens is open. */
  pressed?: boolean;
  disabled?: boolean;
  onSelect(): void;
}

/**
 * An agent chat's toolkit: the fixed 54px column of tool buttons down the chat's right edge, under
 * the chat's bar, on the frame's color and parted from the chat by a hairline seam, shown and
 * hidden by Tools (the wrench) in the bar, each of its `tools` opening a pane in the side panel.
 * Activity is not one of them: it sits in the chat's bar beside Tools, always. Tooltips open to
 * its left. It stays at the right edge while the chat's side panel or its Activity (`ActivityPanel`)
 * is docked, the docked column stacking between the chat and it, the open pane's button `pressed`
 * (pressing it again closes the pane). Only
 * an agent's chat has one; a channel or a people chat never does.
 */
export function Toolkit(props: {
  /** Its accessible name, such as "Tools". */
  label: string;
  tools: ReadonlyArray<ToolkitTool>;
}) {
  const button = (tool: ToolkitTool) => (
    <IconButton
      key={tool.id}
      label={tool.label}
      shortcut={tool.shortcut}
      tooltipSide="left"
      aria-pressed={tool.pressed}
      disabled={tool.disabled}
      onClick={tool.onSelect}
    >
      <tool.icon />
    </IconButton>
  );
  return (
    <>
      <Separator orientation="vertical" />
      <Surface
        as="nav"
        tone="sidebar"
        aria-label={props.label}
        data-slot="toolkit"
        data-misty-window-drag-block="true"
        className="flex w-12 flex-none flex-col items-center gap-1 pt-2 pb-2"
      >
        {props.tools.map(button)}
      </Surface>
    </>
  );
}
