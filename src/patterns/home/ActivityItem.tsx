import type { ReactNode } from "react";
import { Pressable } from "../../controls/Pressable";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { RowActions } from "../../overlays/RowActions";
import { Tooltip } from "../../overlays/Tooltip";

/**
 * One thing that happened, in a home's activity column, as Kaneo's home lists them: the face of
 * who did it, then a line naming them (bright) and what they did (muted), what they wrote on a
 * faint bubble when it was a comment (three lines at most), and a quiet line with what it
 * happened to (a task's key and title, a press opening it) and when, the time at the line's end
 * with the full moment in its tooltip. Stack them in a list, 18px apart. A chat's messages are
 * `ChannelMessage`; a task's own history is its activity rows. With `menu` it keeps what can be
 * done about it (a saved version's Download and Restore) in a ⋯ at its first line's end, shown on
 * hover, and the same menu on a right-click.
 */
export function ActivityItem({
  face,
  actor,
  action,
  body,
  subject,
  at,
  atLabel,
  menu,
  menuLabel,
}: {
  /** Their face at `xs`: an `Avatar` or `AgentFace`. */
  face: ReactNode;
  actor: string;
  /** What they did, in words that follow their name ("commented", "moved the task to Done"). */
  action: string;
  /** What they wrote, for a comment. */
  body?: string;
  subject?: { label: string; detail?: string; onOpen?: () => void };
  /** When, in words ("2 hours ago"). */
  at: string;
  /** The full moment, for the time's tooltip. */
  atLabel?: string;
  /** Its actions as menu rows, from a ⋯ at its first line's end and a right-click. */
  menu?: ReactNode | (() => ReactNode);
  /** The ⋯'s name and tooltip. Defaults to "Actions". */
  menuLabel?: string;
}) {
  return (
    <li className="group/row relative flex min-w-0 gap-2.5">
      <span className="flex shrink-0 pt-0.5">{face}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-start gap-2">
          <Text size="meta" tone="muted" wrap className="min-w-0 flex-1">
            <Text bare weight="medium" tone="bright">
              {actor}
            </Text>{" "}
            {action}
          </Text>
          {menu ? <RowActions label={menuLabel ?? "Actions"}>{menu}</RowActions> : null}
        </span>
        {body ? (
          <Surface tone="faint" radius="lg" className="min-w-0 px-2.5 py-2">
            <Text size="meta" lines={3}>
              {body}
            </Text>
          </Surface>
        ) : null}
        <span className="flex min-w-0 items-center gap-2">
          {subject ? (
            subject.onOpen ? (
              <Pressable
                onClick={subject.onOpen}
                className="min-w-0 flex-1 rounded-sm"
              >
                <Text size="caption" tone="muted" className="hover:text-cream">
                  <Text bare weight="medium">
                    {subject.label}
                  </Text>
                  {subject.detail ? ` ${subject.detail}` : null}
                </Text>
              </Pressable>
            ) : (
              <Text size="caption" tone="muted" className="min-w-0 flex-1">
                <Text bare weight="medium">
                  {subject.label}
                </Text>
                {subject.detail ? ` ${subject.detail}` : null}
              </Text>
            )
          ) : (
            <span className="flex-1" />
          )}
          <Tooltip content={atLabel ?? ""}>
            <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
              {at}
            </Text>
          </Tooltip>
        </span>
      </span>
    </li>
  );
}
