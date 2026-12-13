import type { LucideIcon } from "lucide-react";
import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { Pressable } from "../controls/Pressable";
import { OverflowFadeText } from "../layout/OverflowFadeText";

/** The one button an empty or error state may offer. */
export type EmptyStateAction = {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  /**
   * Defaults to `primary`: an empty state's button is the surface's call to action. `secondary`
   * when the surface already has its primary button elsewhere.
   */
  variant?: "primary" | "secondary";
  disabled?: boolean;
  /** Working on the click: the button is disabled until it finishes. */
  loading?: boolean;
};

/** One way into a page that has nothing in it yet: what it does, with its own glyph. */
export type EmptyStateStarter = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
};

/** An empty state: centered in its pane, a title and at most one button; a muted line only when `explain` asks for it. */
export type EmptyStateProps = {
  /**
   * What the pane is waiting for, in a few words. A side pane's quiet note (Kura's inspector with
   * nothing picked) may leave it out and say it in `line` under an `icon` instead.
   */
  title?: string;
  /** A glyph over the words, in a round well, for a side pane's quiet note. */
  icon?: LucideIcon;
  /** The muted line under the title. Drawn only with `explain`, or when there is no title. */
  line?: string;
  /**
   * Draws `line` under the title. Off by default: an empty state says what it is in its title and
   * adds no subtext. Set it only where the line carries something the title can't (a failure's
   * cause), and only when the person asked for that line.
   */
  explain?: boolean;
  action?: EmptyStateAction;
  /**
   * A page's first-run ways in, as cards under the title, in place of `action`: two or three
   * different things to start with (link a repository, start empty, give a task to an agent),
   * each named by a verb and its own glyph. For a page someone opens with nothing in it yet; a
   * list that a filter or search emptied keeps `action` or nothing.
   */
  starters?: readonly EmptyStateStarter[];
  /**
   * Sits in the flow instead of filling the pane: inside a dialog, a list or a section, with its
   * own room above and below. Don't wrap it in a sized box.
   */
  inline?: boolean;
};

function PaneState({
  title,
  icon: Icon,
  line,
  explain = false,
  action,
  starters,
  inline = false,
  role,
}: Pick<
  EmptyStateProps,
  "title" | "icon" | "line" | "explain" | "action" | "starters" | "inline"
> & {
  role?: "alert";
}) {
  const shownLine = explain || !title ? line : undefined;
  return (
    <div
      data-slot="empty-state"
      data-inline={inline || undefined}
      role={role}
      className={cn(
        "grid min-w-0 place-items-center overflow-hidden",
        inline ? "w-full px-4 py-8" : "size-full min-h-0 p-6",
      )}
    >
      <div className="flex max-w-sm flex-col items-center text-center">
        {Icon ? (
          <span
            aria-hidden="true"
            className="mb-3 grid size-10 place-items-center rounded-xl border border-charcoal-border bg-charcoal-card text-cream-muted"
          >
            <Icon />
          </span>
        ) : null}
        {title ? (
          <h2 className="text-page font-semibold text-cream-bright text-balance">
            {title}
          </h2>
        ) : null}
        {shownLine ? (
          <p
            className={cn(
              "text-cream-muted text-balance",
              title ? "mt-1 text-body" : "max-w-56 text-meta",
            )}
          >
            {shownLine}
          </p>
        ) : null}
        {starters?.length ? (
          <ul aria-label={title} className="mt-5 grid w-72 max-w-full gap-2">
            {starters.map((starter) => {
              const Glyph = starter.icon;
              return (
                <li key={starter.label}>
                  <Pressable
                    wash="card"
                    disabled={starter.disabled}
                    onClick={starter.onClick}
                    className="flex h-10 w-full items-center gap-3 rounded-lg border border-charcoal-border px-4 text-control text-cream"
                  >
                    <span
                      aria-hidden="true"
                      className="grid shrink-0 place-items-center text-cream-muted"
                    >
                      <Glyph />
                    </span>
                    <OverflowFadeText className="min-w-0">
                      {starter.label}
                    </OverflowFadeText>
                  </Pressable>
                </li>
              );
            })}
          </ul>
        ) : action ? (
          <Button
            type="button"
            size="lg"
            variant={action.variant ?? "primary"}
            disabled={action.disabled || action.loading}
            onClick={action.onClick}
            className="mt-5"
          >
            {action.label}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Says a pane has nothing in it yet, centered in that pane: a title and one button when there is
 * something to do about it, or, on a page someone opens for the first time, its `starters`: two
 * or three cards that each start it a different way. No subtext: `line` stays hidden unless
 * `explain` is set.
 *
 * `<EmptyState title="No notes yet" action={{ label: "New note", icon: Plus, onClick: create }} />`
 *
 * Inside a dialog, a list or a section, pass `inline` so it takes only the room it needs.
 */
function EmptyState(props: EmptyStateProps) {
  return <PaneState {...props} />;
}

/**
 * Says a pane couldn't load, with the same shape as EmptyState; offer `{ label: "Try again" }`.
 * A failure's cause is information, not subtext, so its `line` is always drawn.
 */
function ErrorState(props: EmptyStateProps) {
  return <PaneState role="alert" explain {...props} />;
}

export { EmptyState, ErrorState };
