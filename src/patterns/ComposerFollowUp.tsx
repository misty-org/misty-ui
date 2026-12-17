// Adapted from T3 Code apps/web/src/composer-logic.ts,
// ComposerPrimaryActions.tsx and composerDispatch.ts, 3230a8a3.
// MIT © 2026 T3 Tools Inc. See NOTICE.
import { CornerUpRight, ListEnd } from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { MessageComposerSend } from "./MessageComposer";

export type ComposerSendShortcut =
  "enter" | "mod-enter" | "mod-enter-multiline";
export type FollowUpBehavior = "steer" | "queue";

export function composerRequiresModifier(
  sendShortcut: ComposerSendShortcut | undefined,
  prompt: string,
) {
  return (
    sendShortcut === "mod-enter" ||
    (sendShortcut === "mod-enter-multiline" && /[\r\n]/.test(prompt))
  );
}

export function alternateComposerSend(
  event: Pick<MouseEvent, "metaKey" | "ctrlKey">,
  platform = navigator.platform,
) {
  return platform.includes("Mac") ? event.metaKey : event.ctrlKey;
}

type ComposerKey = Pick<
  KeyboardEvent,
  "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "repeat" | "keyCode"
> & { isComposing?: boolean };

/** Only resolve the explicit submit and alternate commands in this composer.
 * The host handles suggestions, IME, editing and list continuation first. */
export function composerSubmissionIntentForKey(input: {
  event: ComposerKey;
  sendShortcut?: ComposerSendShortcut;
  prompt: string;
  followUpBehavior?: FollowUpBehavior;
  canQueue?: boolean;
  platform?: string;
}) {
  const { event, prompt, sendShortcut } = input;
  if (
    event.key !== "Enter" ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.repeat ||
    event.altKey
  )
    return null;
  const mod = alternateComposerSend(event, input.platform);
  const required = composerRequiresModifier(sendShortcut, prompt);
  const alternate = mod && input.canQueue && event.shiftKey === required;
  if (!alternate && (event.shiftKey || (required && !mod))) return null;
  if (!input.canQueue) return "send";
  const queue = input.followUpBehavior === "queue";
  return (alternate ? !queue : queue) ? "queue" : "steer";
}

/** Both actions remain available. The send arrow and Enter follow the selected default. */
export function ComposerFollowUp({
  disabled,
  onSteer,
  onQueue,
  behavior = "steer",
  requiresModifier = false,
}: {
  disabled: boolean;
  onSteer(): void;
  onQueue(): void;
  behavior?: FollowUpBehavior;
  requiresModifier?: boolean;
}) {
  const modifier = navigator.platform.includes("Mac") ? "⌘" : "Ctrl";
  const primary = requiresModifier ? modifier + "+Enter" : "Enter";
  const alternate = modifier + (requiresModifier ? "+Shift+Enter" : "+Enter");
  const queue = behavior === "queue";
  const secondary = queue ? onSteer : onQueue;
  const execute = queue ? onQueue : onSteer;
  return (
    <>
      <IconButton
        label={queue ? "Steer message" : "Queue message"}
        hint={
          queue
            ? `Steer the current turn if supported (${alternate})`
            : `Queue as a separate turn (${alternate})`
        }
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={secondary}
      >
        {queue ? <CornerUpRight /> : <ListEnd />}
      </IconButton>
      <MessageComposerSend
        label={queue ? "Queue message" : "Steer message"}
        hint={
          queue
            ? `Queue as a separate turn (${primary}). ${modifier}-click to steer.`
            : `Steer the current turn if supported (${primary}). ${modifier}-click to queue.`
        }
        disabled={disabled}
        onClick={(event) =>
          alternateComposerSend(event) ? secondary() : execute()
        }
      />
    </>
  );
}

/** A quiet live region for new activity in the visible conversation. */
export function ComposerAnnouncement({
  ref,
}: {
  ref: React.Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} aria-live="polite" aria-atomic="true" className="sr-only" />
  );
}
