import {
  forwardRef,
  useCallback,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { ArrowUp, Check, Mic, X, type LucideIcon } from "lucide-react";
import { Textarea } from "../controls/Textarea";
import { Text } from "../display/Text";
import { IconButton, type IconButtonProps } from "../controls/IconButton";
import { CompactControls } from "../controls/RowContext";
import {
  ActionBar,
  type ActionBarItem,
  type ActionBarSize,
} from "../layout/ActionBar";
import { commitScrollPosition } from "../layout/observe_scroll_content";
import { PathLine, type PathLineSegment } from "../layout/PathLine";
import { cn } from "../class_names";
import { NewMessagesLine } from "./channel/ChannelLayout";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { uiPx } from "../lib/ui_scale";
import { useTouch } from "../lib/FormFactor";
import { useKeyboardInset } from "../touch/device_frame";

/** The text box without its inset and type; the box grows to 180px, then scrolls. */
const textBaseClass =
  "block w-full max-h-40 min-w-0 resize-none whitespace-pre-wrap break-words";

/**
 * Shared by the plain composer's input and a mention overlay drawn over it, so their text wraps
 * identically. Body text at every window size.
 */
export const messageComposerTextClass = `${textBaseClass} px-1 py-2 text-body`;

/** The text box grows between these heights: one line, then up to max-h-40. */
const minInputPx = 38;
const maxInputPx = 160;
const channelInputPx = 32;

const channelTextClass = "px-1 py-1.5 text-body leading-5";

/**
 * plain: a bordered box that sits in its pane. card: the box floats as one roomy rounded card
 * on its raised fill alone (no edge, no shadow), the text and its bar inset alike
 * so the + glyph lines up with the text above it. dock: every chat's composer, floating at the
 * chat's foot as a card, set in 18px from the pane's sides and 13.5px from its bottom.
 * A tinted fill and hairline edge set it apart from the pane. It starts with one line
 * of text over its bar and grows upward with the text. It sits in
 * `composerDockClass`. channel: one bar that never wraps: the leading `items` (the +
 * menu), the text, then `end` (emoji, Send), all in one row; as the text grows to more lines the
 * buttons stay on its last line's row.
 */
export type MessageComposerVariant = "plain" | "card" | "dock" | "channel";

const boxClass = {
  plain: "rounded-xl border border-edge-faint",
  card: "relative rounded-xl border border-edge-faint",
  dock: "relative flex flex-col rounded-xl border border-edge-faint px-2 pt-1.5 pb-2",
  channel: "relative rounded-xl border border-edge-faint",
} as const;
/** The box's fill while nothing is dragged over it. */
const restingClass = {
  plain: "bg-charcoal-card",
  card: "bg-charcoal-card",
  dock: "bg-composer",
  channel: "bg-charcoal-hover",
} as const;
/** Files dragged over the box. */
const draggingClass = {
  plain: "bg-charcoal-hover",
  card: "bg-charcoal-hover",
  dock: "bg-charcoal-hover",
  channel: "bg-charcoal-active",
} as const;

/** The card's text: 15px in a 24.75px line, or body type in a taller box when roomy. */
const cardTextClass = {
  compact: "min-h-11 px-0.5 py-1 text-control leading-5.5",
  roomy: "min-h-16 px-0.5 py-1.5 text-body",
} as const;

/** The dock's text: one line at rest, 15px in a 24.75px line, the height of a control. */
const dockTextClass = "min-h-8 px-0.5 py-1.5 text-control leading-5.5";

export type MessageComposerProps = Omit<ComponentProps<"div">, "children"> & {
  inputProps: ComponentProps<typeof Textarea> & {
    [key: `data-${string}`]: unknown;
  };
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  /** plain (default), card or channel; see MessageComposerVariant. */
  variant?: MessageComposerVariant;
  /** card only: a taller box in body type, for a chat with nothing in it yet. */
  roomy?: boolean;
  /** Files are dragged over the box: its edge and fill say it will take them. */
  dragging?: boolean;
  /**
   * Above the text, inside the box: a reply banner, attachment chips. In the card it is laid in
   * one row that scrolls sideways when it outruns the box, never a stack.
   */
  context?: ReactNode;
  /** Drawn over the text box, such as mention highlights or a suggestion popup's anchor. */
  overlay?: ReactNode;
  /**
   * dock only: what can be typed next, such as commands or mentions, as a `SuggestionPopup` with
   * `composer`. It floats above the whole box, as wide as it.
   */
  suggestions?: ReactNode;
  /**
   * card only: rows about the chat's state at the top of the box, above the text, such as
   * messages queued to send next: each a ComposerStatusRow, together on one faint fill.
   */
  status?: ReactNode;
  /** An inline validation error linked to the editable prompt. */
  validationMessage?: string;
  /**
   * The bar under the text, in order: the leading controls (the + menu with attach and screen
   * capture, the mode as its icon), then the one long name that may shorten, the model, marked
   * `shrink` and stood at the end beside Send (`place: "end"`). Where the chat works (its computer,
   * folder and branch) is never here: that is `path`. It never wraps: labels turn into icons, the shrink item fades, then items fold
   * into ⋯, in the order their priorities say. In the channel variant they sit before the text,
   * in its row.
   */
  items?: ReadonlyArray<ActionBarItem>;
  /**
   * The bar's end, which never folds: the last controls and the send (or stop) button. In the
   * channel variant it sits after the text, in its row.
   */
  end?: ReactNode;
  /** The bar's accessible name. Default "Message options". */
  barLabel?: string;
  /** The bar's control height: md 36 (default) or sm 27. */
  barSize?: ActionBarSize;
  /** Where the chat works, as one quiet line under the box: computer › folder › branch. */
  path?: ReadonlyArray<PathLineSegment>;
  /** The path line's accessible name. Default "Where this chat works". */
  pathLabel?: string;
  /** Layout classes for the wrapper that holds the box and its path line, when there is one. */
  frameClassName?: string;
};

/**
 * The foot of a chat's pane that holds its `dock` composer, with what goes just above it (who is
 * typing, an error, the context bar), all set 18px in from the pane's sides, the composer's card
 * floating 13.5px above the pane's bottom. Wrap the composer in an element with this class.
 */
export const composerDockClass =
  "w-full shrink-0 px-3 sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]";

const floatingDockClass = cn(
  "pointer-events-none relative z-[var(--stack-sticky)] -mt-(--composer-dock-h) pt-6 *:pointer-events-auto",
  "bg-[linear-gradient(to_bottom,transparent_calc(var(--spacing)*6),var(--color-pane)_calc(var(--spacing)*6))]",
  "[&>[data-slot=new-messages-line]]:absolute [&>[data-slot=new-messages-line]]:inset-x-0 [&>[data-slot=new-messages-line]]:-top-2",
);

/**
 * TypingLine stays in flow so the measured dock height reserves its row in the
 * message scroller, even between typing updates. Only NewMessagesLine floats in
 * the transparent strip above the dock. It finds the scroller with `composerScrollClass`,
 * shows "Jump to latest" once that is scrolled well up, and counts `[data-message]` elements added
 * while it is, so no chat wires its own. It goes right after the chat's scroller in their column, and the scroller
 * takes `composerScrollClass`, so its last message scrolls clear of the card and its scrollbar
 * stops above it. The dock writes its
 * height to its parent as `--composer-dock-h`, which both read. Not for a page that only shows a
 * placeholder composer, which sits in `composerDockClass` alone. On a touch screen it rides the
 * keyboard, moved by a spring on the compositor, and keeps the newest message in view as the
 * keyboard comes and goes when the person was reading the end.
 */
export function ComposerDock({
  column = false,
  className,
  children,
  ...props
}: ComponentProps<"section"> & {
  /** Holds what is in it to the column an agent's messages read in, so their edges line up. */
  column?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  const [newBelow, setNewBelow] = useState(0);
  const scrollerRef = useRef<HTMLElement | null>(null);
  const touch = useTouch();
  const keyboard = useKeyboardInset(touch);
  const keyboardRef = useRef(0);
  const measureRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const dock = ref.current;
    const host = dock?.parentElement;
    if (!dock || !host) return;
    const measure = () => {
      host.style.setProperty("--composer-dock-h", `${dock.offsetHeight}px`);
      if (touch) dock.style.marginTop = `-${dock.offsetHeight}px`;
    };
    measureRef.current = measure;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dock);
    return () => {
      observer.disconnect();
      host.style.removeProperty("--composer-dock-h");
      dock.style.marginTop = "";
      dock.style.marginBottom = "";
    };
  }, [touch]);
  useLayoutEffect(() => {
    if (!touch) return;
    const dock = ref.current;
    if (!dock) return;
    const scroller =
      scrollerRef.current ??
      dock.parentElement?.querySelector<HTMLElement>(
        ":scope > .misty-scrollbar-composer",
      ) ??
      null;
    const atEnd =
      scroller !== null &&
      scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 48;
    const delta = keyboard - keyboardRef.current;
    keyboardRef.current = keyboard;
    dock.style.marginBottom = keyboard > 0 ? `${keyboard}px` : "";
    measureRef.current();
    if (scroller && atEnd && delta !== 0) scroller.scrollTop += delta;
  }, [touch, keyboard]);
  useEffect(() => {
    const dock = ref.current;
    const host = dock?.parentElement;
    if (!dock || !host) return;
    const find = () => {
      if (scrollerRef.current?.isConnected) return scrollerRef.current;
      scrollerRef.current = host.querySelector<HTMLElement>(
        ":scope > .misty-scrollbar-composer",
      );
      return scrollerRef.current;
    };
    let atBottom = true;
    let wasAway = false;
    let counted = 0;
    let frame = 0;
    let arrived: Element[] = [];
    const read = () => {
      frame = 0;
      const scroller = find();
      if (!scroller) return;
      const fresh = arrived;
      arrived = [];
      const distance =
        scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
      if (fresh.length && !atBottom) {
        const bottom = scroller.getBoundingClientRect().bottom;
        const below = fresh.filter(
          (message) =>
            message.isConnected &&
            message.getBoundingClientRect().top >= bottom - 1,
        ).length;
        if (below) {
          counted += below;
          setNewBelow(counted);
        }
      }
      atBottom = distance <= 48;
      if (atBottom && counted) {
        counted = 0;
        setNewBelow(0);
      }
      const away = distance > 240;
      if (away !== wasAway) {
        wasAway = away;
        setAway(away);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    const onScroll = (event: Event) => {
      if (event.target === find()) schedule();
    };
    const onChange = (records: MutationRecord[]) => {
      let grew = false;
      for (const record of records) {
        if (dock.contains(record.target)) continue;
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          grew = true;
          if (!atBottom) {
            if (node.matches("[data-message]")) arrived.push(node);
            else if (node.firstElementChild)
              arrived.push(...node.querySelectorAll("[data-message]"));
          }
        }
      }
      if (grew) schedule();
    };
    schedule();
    host.addEventListener("scroll", onScroll, { capture: true, passive: true });
    const watcher = new MutationObserver(onChange);
    watcher.observe(host, { childList: true, subtree: true });
    const resizer = new ResizeObserver(schedule);
    resizer.observe(host);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("scroll", onScroll, { capture: true });
      watcher.disconnect();
      resizer.disconnect();
      scrollerRef.current = null;
    };
  }, []);
  return (
    <section
      ref={ref}
      data-slot="composer-dock"
      className={cn(
        composerDockClass,
        floatingDockClass,
        touch &&
          "pb-[max(0.75rem,calc(var(--inset-bottom)-var(--keyboard-h)))]",
        className,
      )}
      {...props}
    >
      {column ? (
        <div className="mx-auto flex w-full max-w-201 min-w-0 flex-col">
          {children}
        </div>
      ) : (
        children
      )}
      <NewMessagesLine
        count={newBelow}
        away={away}
        onPress={() => {
          const scroller = scrollerRef.current;
          if (!scroller) return;
          // A smooth scroll would stop at the old end while a reply is streaming.
          scroller.scrollTop = scroller.scrollHeight;
          commitScrollPosition(scroller);
        }}
      />
    </section>
  );
}

/**
 * The scroller a `ComposerDock` floats over: room under its last message and its scrollbar for the
 * card, keeping a clear gap between the last message and the composer's top edge.
 */
export const composerScrollClass =
  "misty-scrollbar-composer pb-[calc(var(--composer-dock-h)-var(--spacing)*2)]";

/**
 * The message box every chat uses. Layout only: feature adapters keep drafts, uploads, mentions
 * and sending. The text grows with its content, the bar under it gives way instead of wrapping,
 * and the path line sits under the box.
 *
 * ```tsx
 * <MessageComposer
 *   inputProps={{ value, onChange, "aria-label": "Message" }}
 *   items={[
 *     { id: "add", icon: Plus, label: "Add", priority: 3, render: () => <AddMenu />, menu: <AddRows /> },
 *     { id: "model", icon: Cpu, label: model.name, priority: 2, shrink: true, render: …, menu: … },
 *   ]}
 *   end={<MessageComposerSend label="Send" disabled={!value.trim()} />}
 *   path={[{ icon: Layers, label: space.name }, { icon: Folder, label: folder.name }]}
 * />
 * ```
 */
export const MessageComposer = forwardRef<HTMLDivElement, MessageComposerProps>(
  function MessageComposer(
    {
      inputProps,
      inputRef,
      context,
      overlay,
      suggestions,
      status,
      validationMessage,
      items,
      end,
      barLabel = "Message options",
      barSize = "md",
      path,
      pathLabel = "Where this chat works",
      frameClassName,
      variant = "plain",
      roomy = false,
      dragging = false,
      className,
      ...props
    },
    ref,
  ) {
    const localRef = useRef<HTMLTextAreaElement>(null);
    const validationId = useId();
    const textareaRef = inputRef ?? localRef;
    const measured = useRef<string | null>(null);
    const heightPxRef = useRef<number | null>(null);
    const oneBar = variant === "channel";
    const leastPx = oneBar ? channelInputPx : minInputPx;
    const resize = useCallback(
      (allowShrink = true) => {
        const input = textareaRef.current;
        if (!input) return;
        const minPx = uiPx(leastPx);
        const maxPx = uiPx(maxInputPx);
        if (!input.value) {
          if (heightPxRef.current !== minPx) {
            input.style.height = `${minPx}px`;
            heightPxRef.current = minPx;
          }
          measured.current = "";
          return;
        }
        if (allowShrink) {
          input.style.height = "0px";
        }
        const nextPx = Math.min(maxPx, Math.max(minPx, input.scrollHeight));
        if (allowShrink || heightPxRef.current !== nextPx) {
          input.style.height = `${nextPx}px`;
          heightPxRef.current = nextPx;
        }
        measured.current = input.value;
      },
      [textareaRef, leastPx],
    );
    useLayoutEffect(() => {
      const input = textareaRef.current;
      if (!input) return;
      const value = input.value;
      const prev = measured.current;
      const minPx = uiPx(leastPx);
      const maxPx = uiPx(maxInputPx);
      if (!value) {
        if (heightPxRef.current !== minPx) {
          input.style.height = `${minPx}px`;
          heightPxRef.current = minPx;
        }
        measured.current = "";
        return;
      }
      if (prev !== null) {
        // Shortening text on a single-line box already at minimum height can never shrink further.
        if (
          heightPxRef.current === minPx &&
          !value.includes("\n") &&
          value.length <= prev.length
        ) {
          measured.current = value;
          return;
        }
        // Appending text to a box already capped at max height cannot grow taller.
        if (heightPxRef.current === maxPx && value.startsWith(prev)) {
          measured.current = value;
          return;
        }
        // Growing text: never collapse to 0px; only expand if scrollHeight exceeds clientHeight.
        if (value.startsWith(prev) || value.length >= prev.length) {
          if (input.scrollHeight <= input.clientHeight) {
            measured.current = value;
            return;
          }
          resize(false);
          return;
        }
      }
      resize(true);
    }, [inputProps.value, textareaRef, leastPx, resize]);
    useLayoutEffect(() => {
      const input = textareaRef.current;
      if (!input || typeof ResizeObserver === "undefined") return;
      let width = input.clientWidth;
      const observer = new ResizeObserver(() => {
        if (width === input.clientWidth) return;
        width = input.clientWidth;
        resize();
      });
      observer.observe(input);
      return () => observer.disconnect();
    }, [textareaRef, resize]);

    const hasBar = Boolean(items?.length || end);
    const docked = variant === "dock";
    const card = variant === "card" || variant === "channel" || docked;
    const box = (
      <div
        ref={ref}
        data-slot="message-composer"
        data-variant={variant}
        className={cn(
          "min-w-0 text-cream",
          boxClass[variant],
          dragging ? draggingClass[variant] : restingClass[variant],
          className,
        )}
        {...props}
      >
        {docked ? suggestions : null}
        {card && status ? (
          <div
            data-slot="message-composer-status"
            className="m-1 mb-0 flex min-w-0 flex-col gap-0.5 rounded-lg bg-row-hover empty:hidden"
          >
            {status}
          </div>
        ) : null}
        {validationMessage ? (
          <Text
            id={validationId}
            role="alert"
            wrap
            size="caption"
            tone="danger"
            className="m-0 px-3 pt-2"
          >
            {validationMessage}
          </Text>
        ) : null}
        {card && context ? (
          <div
            data-slot="message-composer-context"
            className="flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden px-3 pt-2.5"
          >
            {context}
          </div>
        ) : (
          context
        )}
        <div
          data-slot="message-composer-text"
          className={cn(
            "flex min-w-0 items-end gap-1",
            oneBar
              ? "p-1"
              : docked
                ? "px-3"
                : card
                  ? hasBar
                    ? "px-3 pt-2.5"
                    : "px-3 py-2.5"
                  : hasBar
                    ? "px-2 pt-1.5"
                    : "p-1.5",
          )}
        >
          {oneBar && items?.length ? (
            <div
              data-slot="message-composer-start"
              className="flex h-8 shrink-0 items-center"
            >
              <ActionBar
                label={barLabel}
                size={barSize}
                width="content"
                items={items}
              />
            </div>
          ) : null}
          <div className="relative min-w-0 flex-1">
            {overlay}
            <Textarea
              {...inputProps}
              aria-invalid={
                validationMessage ? true : inputProps["aria-invalid"]
              }
              aria-describedby={
                validationMessage
                  ? [inputProps["aria-describedby"], validationId]
                      .filter(Boolean)
                      .join(" ")
                  : inputProps["aria-describedby"]
              }
              variant="composer"
              ref={textareaRef}
              rows={1}
              className={cn(
                oneBar
                  ? [textBaseClass, channelTextClass]
                  : docked
                    ? [textBaseClass, dockTextClass]
                    : card
                      ? [
                          textBaseClass,
                          cardTextClass[roomy ? "roomy" : "compact"],
                        ]
                      : messageComposerTextClass,
                inputProps.className,
              )}
            />
          </div>
          {oneBar && end ? (
            <div
              data-slot="message-composer-end"
              className="flex h-8 shrink-0 items-center gap-1"
            >
              {end}
            </div>
          ) : null}
        </div>
        {hasBar && !oneBar && (
          <div
            data-slot="message-composer-bar"
            className={cn(
              "flex min-w-0",
              docked ? "px-2" : card ? "px-2 pt-1 pb-2" : "px-1.5 pb-1.5",
            )}
          >
            <ActionBar
              label={barLabel}
              size={barSize}
              items={items ?? []}
              end={
                docked && end ? (
                  <span className="flex items-center gap-1">{end}</span>
                ) : (
                  end
                )
              }
            />
          </div>
        )}
      </div>
    );
    if (!path?.length) return box;
    return (
      <div
        data-slot="message-composer-frame"
        className={cn("flex min-w-0 flex-col", frameClassName)}
      >
        {box}
        <PathLine label={pathLabel} segments={path} className="mt-1 px-3" />
      </div>
    );
  },
);

/**
 * The send button every composer shares, the height of every other control in the composer's row
 * (controls in one row share one height); a running agent can put its Stop button (the same size)
 * there instead.
 */
export function MessageComposerSend({
  busy,
  disabled,
  onClick,
  onMouseDown,
  onPointerDown,
  ...props
}: Omit<IconButtonProps, "children"> & {
  /** Sending: the button is disabled until it finishes. */
  busy?: boolean;
}) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const lastTouchSubmitRef = useRef(0);
  const isDisabled = Boolean(disabled || busy);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const onTouchStart = (event: TouchEvent) => {
      // Ordinary buttons need the browser's click after a completed tap.
      // Only form submission bypasses that click and needs duplicate suppression.
      if (el.disabled || el.type !== "submit" || !el.form) return;
      event.preventDefault();
      lastTouchSubmitRef.current = Date.now();
      el.form.requestSubmit(el);
    };
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
    };
  }, []);

  return (
    <IconButton
      ref={buttonRef}
      variant="primary"
      data-composer-action=""
      {...props}
      className={cn("rounded-full", props.className)}
      onClick={(event) => {
        if (Date.now() - lastTouchSubmitRef.current < 400) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      onMouseDown={(event) => {
        event.preventDefault();
        onMouseDown?.(event);
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        onPointerDown?.(event);
      }}
      disabled={isDisabled}
    >
      <ArrowUp />
    </IconButton>
  );
}

/**
 * The stop button that stands in Send's place while an agent or Bot runs: a soft neutral disc
 * the same size as Send, with a crisp centered stop square.
 */
export function MessageComposerStop({
  stopping,
  disabled,
  onMouseDown,
  onPointerDown,
  ...props
}: Omit<IconButtonProps, "children"> & {
  /** Stopping: disables the button while cancellation settles. */
  stopping?: boolean;
}) {
  return (
    <IconButton
      variant="soft"
      data-composer-action=""
      {...props}
      className={cn("rounded-full", props.className)}
      onMouseDown={(event) => {
        event.preventDefault();
        onMouseDown?.(event);
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        onPointerDown?.(event);
      }}
      disabled={Boolean(disabled || stopping)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-(--ui-icon) shrink-0"
        fill="currentColor"
      >
        <rect x="3.5" y="3.5" width="9" height="9" rx="1.75" />
      </svg>
    </IconButton>
  );
}

/** Display tentative speech outside the editable draft and its send path. */
export function ComposerDictationPreview({ text }: { text: string }) {
  const words = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = words.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [text]);
  if (!text) return null;
  return (
    <div
      className="flex min-w-0 items-start gap-2 px-2 py-1"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <Text size="meta" tone="muted" className="shrink-0">
        Preview
      </Text>
      <div
        ref={words}
        className="max-h-14 min-w-0 flex-1 overflow-y-auto break-words text-meta text-cream"
      >
        {text}
      </div>
    </div>
  );
}

/** Local dictation always returns text to the draft. Its finish action is distinct from Send. */
export function ComposerDictation({
  phase,
  shortcut,
  onToggle,
  onCancel,
}: {
  phase: "idle" | "starting" | "recording" | "transcribing";
  shortcut?: string;
  onToggle: () => void;
  onCancel: () => void;
}) {
  const busy = phase === "starting" || phase === "transcribing";
  const recording = phase === "recording";
  const label = {
    idle: "Dictate on this computer",
    starting: "Starting microphone",
    recording: "Finish dictation",
    transcribing: "Transcribing on this computer",
  }[phase];
  return (
    <>
      <span
        role="status"
        className="sr-only"
        data-misty-dictating={phase !== "idle" ? "" : undefined}
      >
        {recording ? "Recording dictation" : busy ? label : ""}
      </span>
      {phase !== "idle" && (
        <IconButton label="Cancel dictation" onClick={onCancel}>
          <X />
        </IconButton>
      )}
      <IconButton
        label={label}
        shortcut={shortcut}
        disabled={busy}
        state={busy ? "working" : undefined}
        variant={recording ? "soft" : "quiet"}
        onClick={onToggle}
      >
        {recording ? <Check /> : <Mic />}
      </IconButton>
    </>
  );
}

/**
 * One row at the top of a card composer, about the chat's state: a muted glyph, what it says
 * (fading at the edge), and its actions at the end. 36px, the rows together on one faint fill;
 * the row makes its actions 27px, buttons and icon buttons alike. A row that is someone's (a
 * message queued in a shared thread, waiting for the turn that runs) leads with their `face`, an
 * `Avatar` at `glyph` size, in the glyph's place, so the queue reads in order with who sent each.
 */
export function ComposerStatusRow(props: {
  icon?: LucideIcon;
  /** Whose row it is: an `Avatar size="glyph"`, drawn where the glyph would be. */
  face?: ReactNode;
  /** A short muted word before the text, such as "Queued". */
  label?: string;
  children: ReactNode;
  /** Small quiet buttons at the row's end. */
  actions?: ReactNode;
}) {
  const Icon = props.icon;
  const touch = useTouch();
  return (
    <div
      data-slot="composer-status-row"
      data-touch-row={touch ? "" : undefined}
      className={cn(
        "flex h-8 min-w-0 items-center gap-2 rounded-lg pl-2 text-meta text-cream-muted",
        touch ? "pr-2" : "pr-1",
      )}
    >
      {props.face ? (
        <span className="flex size-4 shrink-0 items-center justify-center">
          {props.face}
        </span>
      ) : Icon ? (
        <Icon aria-hidden className="shrink-0" />
      ) : null}
      {props.label ? (
        <OverflowFadeText full className="max-w-1/3">
          {props.label}
        </OverflowFadeText>
      ) : null}
      <OverflowFadeText full className="flex-1 text-cream">
        {props.children}
      </OverflowFadeText>
      {props.actions ? (
        <span
          className={cn(
            "flex shrink-0 items-center",
            touch ? "gap-3" : "gap-(--ui-control-gap)",
          )}
        >
          <CompactControls on={!touch}>{props.actions}</CompactControls>
        </span>
      ) : null}
    </div>
  );
}

/**
 * A file waiting to go with the message, in the composer's `context` row: its kind's glyph, its
 * name (fading when long) and a × that takes it off. For pictures shown as thumbnails, a chat
 * draws its own tile.
 */
export function ComposerAttachment(props: {
  icon: LucideIcon;
  name: string;
  onRemove(): void;
}) {
  const Icon = props.icon;
  return (
    <div
      data-slot="composer-attachment"
      className="flex h-8 max-w-56 min-w-0 shrink-0 items-center gap-1.5 rounded-md bg-control-hover pr-0.5 pl-2 text-control text-cream"
    >
      <Icon aria-hidden className="shrink-0 text-cream-muted" />
      <OverflowFadeText className="min-w-0">{props.name}</OverflowFadeText>
      <IconButton
        size="sm"
        label={`Remove ${props.name}`}
        onClick={props.onRemove}
      >
        <X />
      </IconButton>
    </div>
  );
}
