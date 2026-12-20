import {
  FolderOpen,
  Laptop,
  PanelsTopLeft,
  SquareTerminal,
} from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { IconButton } from "../controls/IconButton";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { StateMark } from "../display/StateMark";
import { FramedBar } from "../layout/FramedBar";
import { Separator } from "../layout/Separator";
import { uiPx } from "../lib/ui_scale";
import { Tooltip } from "../overlays/Tooltip";

export type TerminalWorkspace = "herdr" | "shells";

export type TerminalWorkspaceChoiceProps = {
  value: TerminalWorkspace;
  onChange(value: TerminalWorkspace): void;
};

/** Both the floating title and the full workspace control the same client. */
export function TerminalWorkspaceChoice({
  value,
  onChange,
  compact,
  size = "md",
}: TerminalWorkspaceChoiceProps & { compact: boolean; size?: "sm" | "md" }) {
  return (
    <ChoiceGroup<TerminalWorkspace>
      label="Terminal workspace"
      value={value}
      onChange={onChange}
      size={size}
      track={compact && size === "md" ? "bare" : "well"}
      options={[
        {
          value: "herdr",
          label: "Herdr",
          icon: PanelsTopLeft,
          iconOnly: compact,
        },
        {
          value: "shells",
          label: "Shells",
          icon: SquareTerminal,
          iconOnly: compact,
        },
      ]}
    />
  );
}

/** A paired host can offer plain shells without the Herdr sidecar. */
export function TerminalProjectActions({
  project,
  busy,
  onShell,
  onHerdr,
}: {
  project: string;
  busy: boolean;
  onShell(): void;
  onHerdr?: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={project}
      className="flex flex-wrap justify-end gap-1"
    >
      {onHerdr && (
        <Button variant="secondary" disabled={busy} onClick={onHerdr}>
          Start Herdr
        </Button>
      )}
      <Button disabled={busy} onClick={onShell}>
        New shell
      </Button>
    </div>
  );
}

/** The default action starts a private shell. Folder access is always a separate choice. */
export function TerminalStart({
  herdr = false,
  busy,
  onStart,
  onOpenFolder,
  reconnect,
}: {
  herdr?: boolean;
  busy: boolean;
  onStart(): void;
  onOpenFolder(): void;
  reconnect?: { folder: string; onSelect(): void };
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto p-4">
      <div className="m-auto flex w-full max-w-sm flex-col items-center gap-2 text-center">
        <Text as="h2" size="page" tone="bright" weight="semibold">
          {reconnect
            ? "Herdr client disconnected"
            : herdr
              ? "Open Herdr"
              : "Open a local terminal"}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {reconnect
            ? reconnect.folder
              ? "Reconnect to the same project on this computer."
              : "Reconnect to the same private folder on this computer."
            : "Start in a private folder on this computer."}
        </Text>
        {reconnect?.folder && (
          <Text
            size="meta"
            tone="bright"
            full={reconnect.folder}
            className="max-w-full"
          >
            {reconnect.folder}
          </Text>
        )}
        <div className="flex flex-wrap justify-center gap-2 py-2">
          <Button
            variant="primary"
            icon={SquareTerminal}
            disabled={busy}
            onClick={reconnect?.onSelect ?? onStart}
          >
            {reconnect ? "Reconnect" : herdr ? "Start Herdr" : "New terminal"}
          </Button>
          {reconnect?.folder && (
            <Button variant="secondary" disabled={busy} onClick={onStart}>
              Start Herdr
            </Button>
          )}
          <Button
            variant="secondary"
            icon={FolderOpen}
            disabled={busy}
            onClick={onOpenFolder}
          >
            Open folder
          </Button>
        </div>
        <Text size="meta" tone="muted" wrap>
          Linking a project folder also lets your agents read and change its
          files.
        </Text>
      </div>
    </div>
  );
}

/** The focused TUI uses the window's existing title row for its Misty controls. */
export function TerminalTitleSlot({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      data-misty-window-drag-block="true"
      data-slot="terminal-title-slot"
      className="flex shrink-0 items-center gap-1 empty:hidden"
    />
  );
}

/** Switch terminal clients without changing how a shell pane displays its transcript. */
export function TerminalWorkspaceBar({
  value,
  titleSlot,
  onChange,
  onChooseComputer,
  choiceInTitle = false,
  hideViewSwitch = false,
  session,
  workbenchAction,
  children,
}: TerminalWorkspaceChoiceProps & {
  titleSlot?: HTMLElement | null;
  onChooseComputer?: () => void;
  choiceInTitle?: boolean;
  hideViewSwitch?: boolean;
  /** Full project and computer context, shown on the name only. */
  session?: { label: string; full: string; muted?: boolean };
  workbenchAction?: ReactNode;
  children?: ReactNode;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const hasWorkbenchAction = Boolean(workbenchAction);
  useLayoutEffect(() => {
    if (
      titleSlot ||
      choiceInTitle ||
      !bar.current ||
      typeof ResizeObserver === "undefined"
    )
      return;
    // Reserve room for the project name, detach and sessions controls.
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setCompact(
          (entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width) <
            uiPx(hasWorkbenchAction ? 382 : 336),
        );
    });
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, [choiceInTitle, hasWorkbenchAction, titleSlot]);
  if (titleSlot && value === "herdr")
    return createPortal(
      <>
        {!hideViewSwitch && (
          <IconButton label="Switch to Shells" onClick={() => onChange("shells")}>
            <SquareTerminal />
          </IconButton>
        )}
        {workbenchAction}
        {children}
      </>,
      titleSlot,
    );
  if (
    choiceInTitle &&
    !children &&
    !session &&
    !onChooseComputer &&
    !workbenchAction
  )
    return null;
  const context = session && session.full !== session.label ? session.full : "";
  return (
    <>
      <div
        ref={bar}
        data-slot="terminal-workspace-bar"
        data-compact={compact || undefined}
        className="@container/terminal flex h-10 w-full min-w-0 shrink-0 items-center gap-1 border-b-[length:var(--hairline)] border-[var(--workbench-divider)] bg-pane px-2 text-[var(--workbench-foreground)] data-[compact]:gap-0.5 data-[compact]:px-1"
      >
        {!choiceInTitle && !hideViewSwitch && (
          <TerminalWorkspaceChoice
            value={value}
            onChange={onChange}
            compact={compact}
          />
        )}
        {session && (
          <div className="min-w-0 flex-1">
            <Tooltip content={context}>
              <Text
                size="meta"
                tone={session.muted ? "muted" : "default"}
                className="w-fit max-w-full"
                full={!context}
              >
                {session.label}
              </Text>
            </Tooltip>
          </div>
        )}
        {children}
        {workbenchAction}
        {onChooseComputer ? (
          <IconButton
            className="ml-auto"
            label="Choose computer"
            onClick={onChooseComputer}
          >
            <Laptop />
          </IconButton>
        ) : null}
      </div>
      <Separator />
    </>
  );
}

export type TerminalPaneBarProps = {
  title: string;
  state?: "idle" | "working" | "blocked" | "unknown";
  focused?: boolean;
  onFocusPane?: () => void;
  children?: ReactNode;
};

/** A terminal split owns its header rule. SplitHandle draws the seam between siblings. */
export function TerminalPaneBar({
  title,
  state,
  focused,
  onFocusPane,
  children,
}: TerminalPaneBarProps) {
  const content = (
    <>
      <span
        data-slot="terminal-pane-mark"
        className="grid size-4 shrink-0 place-items-center text-cream-muted"
      >
        {state === "blocked" ? (
          <StateMark kind="waiting" />
        ) : state === "working" ? (
          <StateMark kind="working" />
        ) : (
          <SquareTerminal aria-hidden className="size-4" />
        )}
      </span>
      <Text
        as="span"
        size="meta"
        tone={focused ? "bright" : "default"}
        full={title}
        className="min-w-0"
      >
        {title}
      </Text>
    </>
  );
  return (
    <>
      <FramedBar
        data-terminal-pane-bar=""
        size="tools"
        className="gap-1 px-1"
        start={
          onFocusPane ? (
            <Button
              variant="quiet"
              justify="start"
              shrink
              aria-label={`Focus ${title}`}
              aria-pressed={focused}
              className="gap-2 overflow-hidden px-2"
              onClick={onFocusPane}
            >
              {content}
            </Button>
          ) : (
            <span className="flex min-w-0 items-center gap-2 overflow-hidden border border-transparent px-2">
              {content}
            </span>
          )
        }
      >
        {children && (
          <div className="flex shrink-0 items-center gap-1">{children}</div>
        )}
      </FramedBar>
      <Separator />
    </>
  );
}
