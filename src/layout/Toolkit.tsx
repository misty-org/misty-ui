import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Pressable } from "../controls/Pressable";
import { Text } from "../display/Text";

/** One row of a `Toolkit`: a surface's glyph, name and shortcut. */
export interface ToolkitTool {
  id: string;
  label: string;
  icon: LucideIcon;
  /** The command's shortcut, at the row's end. */
  shortcut?: string;
  /** What the surface holds now (lines changed), before the shortcut. */
  badge?: ReactNode;
  disabled?: boolean;
  onSelect(): void;
}

/**
 * An agent chat's toolkit: the centered list of tools in its side panel while no tab is open (Changes,
 * Browser, Files, Terminal, Side chat, Background tasks), each with its glyph and shortcut. It and
 * the panel's `+` menu are the only places those are picked from: there is never a column of tool
 * buttons beside a chat. The wrench in the chat's bar, named Toolkit, opens and closes the panel.
 */
export function Toolkit(props: {
  /** Heading above the list, e.g. "Open a surface". */
  title?: string;
  tools: ReadonlyArray<ToolkitTool>;
}) {
  return (
    <div
      data-slot="toolkit"
      className="flex min-h-0 flex-1 items-center justify-center p-6"
    >
      <div className="w-full max-w-xs space-y-1">
        {props.title ? (
          <Text as="p" size="caption" tone="muted" className="mb-3 text-center">
            {props.title}
          </Text>
        ) : null}
        {props.tools.map((tool) => (
          <Pressable
            key={tool.id}
            wash="control"
            disabled={tool.disabled}
            onClick={tool.onSelect}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left"
          >
            <Text bare tone="default" className="flex flex-none">
              <tool.icon aria-hidden="true" />
            </Text>
            <span className="flex min-w-0 flex-1">
              <Text size="page" className="min-w-0">
                {tool.label}
              </Text>
            </span>
            {tool.badge}
            {tool.shortcut ? (
              <Text size="meta" tone="muted" className="flex-none">
                {tool.shortcut}
              </Text>
            ) : null}
          </Pressable>
        ))}
      </div>
    </div>
  );
}
