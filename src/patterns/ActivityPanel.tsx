import type { LucideIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Pressable } from "../controls/Pressable";
import { RowTools } from "../controls/RowTools";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { FoldChevron } from "../overlays/MenuChevron";
import { RowActions } from "../overlays/RowActions";
import { Tooltip } from "../overlays/Tooltip";

/**
 * An agent chat's Activity, docked as Claude Code's session panel is: the chat's end column (a
 * FramedPage `end` column of its own, sized by its seam and remembered, `narrow="cover"`), opened
 * and closed by Activity in the chat's bar, beside Toolkit. It has no bar of its own: it starts
 * under the chat's bar with its first `ActivitySection`, and its sections run one under another,
 * each parted from the next by a hairline set at the rows' text, scrolling as one, on the frame's
 * color. It is one docked thing at a time with the side panel: opening it puts the side panel's
 * panes away, and opening a pane puts it away. It opens with the environment (the agent's Project, its working folder and the folders it
 * can reach, a gear opening their dialog), then holds the session (the engine's mark and model, the
 * agent, Instructions and Memory, tokens, cost, effort, sub-agents working and the plan's usage),
 * the connectors, the context window as a `ContextUsage`, the agent's tasks and goal, the outputs,
 * the changes and the turn stats. It is no popup: Escape or a press outside
 * leaves it where it is. A row that leads to a pane opens that pane, which takes its place. Not for
 * a chat's tools that need room of their own, which open as panes in the side panel.
 */
export function ActivityPanel(props: {
  /** Its accessible name. Default "Activity". */
  label?: string;
  children: ReactNode;
}) {
  return (
    <aside
      aria-label={props.label ?? "Activity"}
      data-slot="activity-panel"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="misty-scrollbar-rounded flex min-h-0 flex-1 flex-col overflow-y-auto px-1 pt-1 pb-2 [&>section:first-child]:pt-0 [&>section+section]:border-t [&>section+section]:border-charcoal-border">
        {props.children}
      </div>
    </aside>
  );
}

/**
 * One section of an `ActivityPanel`, as Claude Code's session panel heads its parts
 * (Environment, Connectors, Context): its title alone, muted, in the control role at the regular
 * weight, so the rows under it lead and the title only names them, with what it is about
 * (`subject`: a model, "3/5", "2 turns") muted at its end. It wears no glyph: its rows carry the
 * icons. The panel parts it from the next section by a hairline. With `onToggle` its title folds
 * the rows away, a `FoldChevron` right after it, for a section read only now and then (turn stats).
 * `end` holds one control after the subject (a settings button); `tools` are buttons shown while
 * the heading is hovered. Only inside an `ActivityPanel`; rows that belong together elsewhere are a
 * `RowGroupSection`.
 */
export function ActivitySection(props: {
  sectionRef?: Ref<HTMLElement>;
  title: string;
  subject?: ReactNode;
  end?: ReactNode;
  tools?: ReactNode;
  open?: boolean;
  onToggle?(): void;
  children?: ReactNode;
}) {
  const title = (
    <Text as="h3" bare size="control" tone="muted" className="m-0 flex-none">
      {props.title}
    </Text>
  );
  return (
    <section
      ref={props.sectionRef}
      className="mx-2 flex flex-col py-3"
      aria-label={props.title}
    >
      <header className="group/row relative flex h-8 min-w-0 items-center gap-2">
        {props.onToggle ? (
          <Pressable
            type="button"
            wash="text"
            className="flex flex-none items-center gap-1.5"
            aria-expanded={props.open}
            onClick={props.onToggle}
          >
            {title}
            <Text bare tone="muted" className="flex flex-none">
              <FoldChevron open={Boolean(props.open)} />
            </Text>
          </Pressable>
        ) : (
          title
        )}
        {props.subject ? (
          <Text
            bare
            size="control"
            tone="muted"
            className="ml-auto flex min-w-0 items-center tabular-nums"
          >
            {props.subject}
          </Text>
        ) : null}
        {props.end ? (
          <span className="-mr-1 ml-auto flex flex-none">{props.end}</span>
        ) : null}
        {props.tools ? <RowTools reveal="hover">{props.tools}</RowTools> : null}
      </header>
      {props.onToggle && !props.open ? null : props.children}
    </section>
  );
}

const activityRowClass =
  "flex h-8 min-w-0 flex-1 items-center gap-3 rounded-md px-2 text-left";

/**
 * One fact or place in an `ActivitySection`, as Claude Code's session panel lists them: 36px, its
 * glyph muted (`icon`, or `leading` for a file's, folder's or connector's own mark), its label in
 * the text color at the control size, fading when long, and its `value` muted at the end with
 * tabular numbers ("49%", "12.4k in, 3.1k out"), so the label leads and the value follows. `end`
 * holds one control after the value: a `Switch` for something to turn on and off, a refresh or
 * settings IconButton. `action` is a word that asks the person to do something before this works
 * ("Sign in", "Connect"), at the row's end in the waiting tone, as a button of its own. With
 * `onOpen` the row is a button that takes the control wash under the pointer, reaching a step past
 * the section's text on both sides so the text stays on the section's line; with `menu` its ⋯ shows
 * on hover and the same menu opens on a right-click (`RowActions`, named by `menuLabel`).
 * `children` sit under the row.
 */
export function ActivityRow(props: {
  icon?: LucideIcon;
  leading?: ReactNode;
  label: ReactNode;
  value?: ReactNode;
  end?: ReactNode;
  action?: { label: string; onSelect(): void };
  onOpen?(): void;
  expanded?: boolean;
  menu?: ReactNode;
  menuLabel?: string;
  children?: ReactNode;
}) {
  const Icon = props.icon;
  const mark = props.leading ?? (Icon ? <Icon aria-hidden="true" /> : null);
  const body = (
    <>
      {mark ? (
        <Text bare tone="muted" className="flex flex-none">
          {mark}
        </Text>
      ) : null}
      <span className="flex min-w-0 flex-1">
        <OverflowFadeText>{props.label}</OverflowFadeText>
      </span>
      {props.value === undefined ? null : (
        <Text
          bare
          tone="muted"
          className="flex max-w-[60%] flex-none items-center gap-2 tabular-nums"
        >
          {props.value}
        </Text>
      )}
    </>
  );
  return (
    <>
      <Text
        as="div"
        bare
        size="control"
        tone="default"
        className={`group/row relative -mx-2 flex min-w-0 items-center gap-1 rounded-md transition-colors${props.onOpen ? " hover:bg-control-hover" : ""}${props.menu && !props.end ? " pr-1" : ""}`}
      >
        {props.onOpen ? (
          <Pressable
            type="button"
            className={activityRowClass}
            aria-expanded={props.expanded}
            onClick={props.onOpen}
          >
            {body}
          </Pressable>
        ) : (
          <div className={activityRowClass}>{body}</div>
        )}
        {props.end ? (
          <span className="flex flex-none items-center pr-1">{props.end}</span>
        ) : null}
        {props.action ? (
          <Pressable
            type="button"
            className="flex h-8 flex-none items-center rounded-md px-2 hover:opacity-80"
            onClick={props.action.onSelect}
          >
            <Text bare size="control" tone="waiting">
              {props.action.label}
            </Text>
          </Pressable>
        ) : null}
        {props.menu ? (
          <RowActions label={props.menuLabel ?? "Actions"}>
            {props.menu}
          </RowActions>
        ) : null}
      </Text>
      {props.children}
    </>
  );
}

/**
 * The quiet line under a section's rows that shows the rest of them, as Claude Code's "Show more"
 * under its connectors: muted words with no glyph, brightening under the pointer, set where the
 * rows' text starts. The caller shows the rest and changes the words ("Show less").
 */
export function ActivityMore(props: {
  label: string;
  onSelect(): void;
  expanded?: boolean;
}) {
  return (
    <Text as="div" bare size="control" tone="muted" className="flex min-w-0">
      <Pressable
        type="button"
        wash="text"
        className="flex h-8 items-center"
        aria-expanded={props.expanded}
        onClick={props.onSelect}
      >
        {props.label}
      </Pressable>
    </Text>
  );
}

/** The colors a `ContextUsage` part may wear, from the tab groups' palette. */
export type ContextUsageTone =
  "blue" | "orange" | "cyan" | "purple" | "pink" | "grey";

const toneFill: Record<ContextUsageTone, string> = {
  blue: "bg-[var(--tone-group-blue)]",
  orange: "bg-[var(--tone-group-orange)]",
  cyan: "bg-[var(--tone-group-cyan)]",
  purple: "bg-[var(--tone-group-purple)]",
  pink: "bg-[var(--tone-group-pink)]",
  grey: "bg-[var(--tone-group-grey)]",
};

/** One part of what fills a context window, such as an engine's messages or its tools. */
export interface ContextUsagePart {
  id: string;
  label: string;
  tokens: number;
  tone: ContextUsageTone;
  /** What the part is, in its tooltip. */
  about?: string;
}

/**
 * How full an engine's context window is and with what, as Claude Code's session panel shows it:
 * "24% used" with the tokens over the window muted at its end ("242.2k / 1m"), a bar with each
 * part as a segment in its own color, then one line per part (a small square of its color, its
 * name, its tokens muted and its share of the window). With no `parts` (an engine that doesn't
 * say) the bar is one neutral fill, amber from `high` and red from `full`, and no lines follow.
 * Its colors are the one place besides tab groups where the tab groups' palette is used, since the
 * parts are only told apart by color. `format` writes a count of tokens. Rows that belong with it
 * (when it compacts) follow it as `ActivityRow`s. Only inside an `ActivitySection`; a thin bar of
 * how full one thing is, anywhere else, is a `Meter`.
 */
export function ContextUsage(props: {
  used: number;
  window: number;
  parts?: ReadonlyArray<ContextUsagePart>;
  format(tokens: number): string;
  high?: number;
  full?: number;
}) {
  const share = props.window > 0 ? Math.min(1, props.used / props.window) : 0;
  const percent = (tokens: number) =>
    props.window > 0 ? `${((tokens / props.window) * 100).toFixed(1)}%` : "";
  const parts = props.parts?.filter((part) => part.tokens > 0) ?? [];
  const level =
    share >= (props.full ?? 0.9)
      ? "full"
      : share >= (props.high ?? 0.7)
        ? "high"
        : "";
  return (
    <div className="flex flex-col pb-1">
      <Text
        as="div"
        bare
        size="control"
        tone="default"
        className="flex h-8 min-w-0 items-center gap-3"
      >
        <span className="flex-none tabular-nums">{`${Math.round(share * 100)}% used`}</span>
        <Text bare tone="muted" className="ml-auto flex min-w-0 tabular-nums">
          <OverflowFadeText>{`${props.format(props.used)} / ${props.format(props.window)}`}</OverflowFadeText>
        </Text>
      </Text>
      <div
        role="meter"
        aria-label="Context used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        className="mt-1 mb-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-row-active"
      >
        {parts.length ? (
          parts.map((part) => (
            <span
              key={part.id}
              className={`block h-full flex-none ${toneFill[part.tone]}`}
              style={{ width: `${(part.tokens / props.window) * 100}%` }}
            />
          ))
        ) : (
          <span
            className={
              level === "full"
                ? "block h-full bg-[var(--tone-failed)]"
                : level === "high"
                  ? "block h-full bg-[var(--tone-waiting)]"
                  : "block h-full bg-cream-muted"
            }
            style={{ width: `${Math.max(1, share * 100)}%` }}
          />
        )}
      </div>
      {parts.map((part) => (
        <Text
          key={part.id}
          as="div"
          bare
          size="control"
          tone="muted"
          className="flex h-7 min-w-0 items-center gap-3 tabular-nums"
        >
          <span
            aria-hidden="true"
            className={`size-2.5 flex-none rounded-sm ${toneFill[part.tone]}`}
          />
          <Tooltip content={part.about ?? part.label}>
            <span className="flex min-w-0 flex-1">
              <OverflowFadeText>{part.label}</OverflowFadeText>
            </span>
          </Tooltip>
          <span className="flex-none">{props.format(part.tokens)}</span>
          <Text bare tone="default" className="w-14 flex-none text-right">
            {percent(part.tokens)}
          </Text>
        </Text>
      ))}
    </div>
  );
}
