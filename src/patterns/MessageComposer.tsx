import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { ArrowUp, X, type LucideIcon } from "lucide-react";
import { Textarea } from "../controls/Textarea";
import { IconButton, type IconButtonProps } from "../controls/IconButton";
import { CompactControls } from "../controls/RowContext";
import {
  ActionBar,
  type ActionBarItem,
  type ActionBarSize,
} from "../layout/ActionBar";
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
 * chat's foot as a card: set in 18px from the pane's sides and 13.5px from its bottom, one step
 * brighter than the pane (the card fill) with a hairline edge and the card's 14px corners; one
 * line of text over its bar at rest, growing upward as the text does. It sits in
 * `composerDockClass`. channel: one bar that never wraps: the leading `items` (the +
 * menu), the text, then `end` (emoji, Send), all in one row; as the text grows to more lines the
 * buttons stay on its last line's row.
 */
export type MessageComposerVariant = "plain" | "card" | "dock" | "channel";

const boxClass = {
  plain: "rounded-xl border",
  card: "relative rounded-xl",
  dock: "relative flex flex-col rounded-xl px-2 pt-1.5 pb-2 hairline-outline",
  channel: "relative rounded-xl",
} as const;
/** The box's edge and fill while nothing is dragged over it. */
const restingClass = {
  plain: "border-charcoal-border bg-charcoal-card",
  card: "bg-charcoal-card",
  dock: "bg-charcoal-card outline-charcoal-border",
  channel: "bg-charcoal-hover",
} as const;
/** Files dragged over the box. */
const draggingClass = {
  plain: "border-cream-muted bg-charcoal-hover",
  card: "bg-charcoal-hover hairline-outline outline-charcoal-border-strong",
  dock: "bg-charcoal-hover outline-charcoal-border-strong",
  channel: "bg-charcoal-active hairline-outline outline-charcoal-border-strong",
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
   * card only: rows about the chat's state at the top of the box, above the text, such as
   * messages queued to send next: each a ComposerStatusRow, together on one faint fill.
   */
  status?: ReactNode;
  /**
   * The bar under the text, in order: the leading controls (the + menu with attach and screen
   * capture, the mode), then the one long name that may shorten, such as the model, marked
   * `shrink`. It never wraps: labels turn into icons, the shrink item fades, then items fold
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
  /** Where the chat works, as one quiet line under the box: Space › folder. */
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
  "[&>[data-slot=typing-line]]:absolute [&>[data-slot=typing-line]]:inset-x-4 [&>[data-slot=typing-line]]:top-1",
  "[&>[data-slot=new-messages-line]]:absolute [&>[data-slot=new-messages-line]]:inset-x-0 [&>[data-slot=new-messages-line]]:-top-2",
);

/**
 * A chat's foot, holding its `dock` composer and what sits just above it (who is typing, an
 * error, the context bar), floating over the end of the messages: they scroll on under the card,
 * and the strip just above it stays clear, with no band of the page's color across the chat. The
 * new messages line in that strip wears a small solid plate of its own, so it reads over any
 * message; who is typing stands bare. Who is typing
 * (`TypingLine`) sits in the strip's top rather than in a row of their own. The dock draws the new
 * messages line itself, for every chat: it finds the scroller that takes `composerScrollClass`,
 * shows "Jump to latest" once that is scrolled well up, and counts `[data-message]` elements added
 * while it is, so no chat wires its own. It goes right after the chat's scroller in their column, and the scroller
 * takes `composerScrollClass`, so its last message scrolls clear of the card and its scrollbar
 * stops above it. The dock writes its
 * height to its parent as `--composer-dock-h`, which both read. Not for a page that only shows a
 * placeholder composer, which sits in `composerDockClass` alone. On a touch screen it rides the
 * keyboard, moved by a spring on the compositor, and keeps the newest message in view as the
 * keyboard comes and goes when the person was reading the end.
 */
export function ComposerDock({ className, children, ...props }: ComponentProps<"section">) {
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
      dock.parentElement?.querySelector<HTMLElement>(":scope > .misty-scrollbar-composer") ??
      null;
    const atEnd =
      scroller !== null && scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 48;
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
      scrollerRef.current = host.querySelector<HTMLElement>(":scope > .misty-scrollbar-composer");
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
      const distance = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
      if (fresh.length && !atBottom) {
        const bottom = scroller.getBoundingClientRect().bottom;
        const below = fresh.filter(
          (message) => message.isConnected && message.getBoundingClientRect().top >= bottom - 1,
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
          if (node.matches("[data-message]")) arrived.push(node);
          else if (node.firstElementChild) arrived.push(...node.querySelectorAll("[data-message]"));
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
        touch && "pb-[max(0.75rem,calc(var(--inset-bottom)-var(--keyboard-h)))]",
        className,
      )}
      {...props}
    >
      {children}
      <NewMessagesLine
        count={newBelow}
        away={away}
        onPress={() => {
          const scroller = scrollerRef.current;
          scroller?.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
        }}
      />
    </section>
  );
}

/**
 * The scroller a `ComposerDock` floats over: room under its last message and its scrollbar for the
 * card. The dock's fade strip above the card is left out, so the last message sits close to the card.
 */
export const composerScrollClass =
  "misty-scrollbar-composer pb-[calc(var(--composer-dock-h)-var(--spacing)*6)]";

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
      status,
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
    const textareaRef = inputRef ?? localRef;
    const measured = useRef<string | null>(null);
    const oneBar = variant === "channel";
    const leastPx = oneBar ? channelInputPx : minInputPx;
    const resize = useCallback(() => {
      const input = textareaRef.current;
      if (!input) return;
      input.style.height = "0px";
      input.style.height = `${Math.min(uiPx(maxInputPx), Math.max(uiPx(leastPx), input.scrollHeight))}px`;
      measured.current = input.value;
    }, [textareaRef, leastPx]);
    useLayoutEffect(() => {
      const input = textareaRef.current;
      if (!input) return;
      if (
        measured.current !== null &&
        input.value.startsWith(measured.current) &&
        input.scrollHeight <= input.clientHeight
      )
        measured.current = input.value;
      else resize();
    }, [inputProps.value, textareaRef, resize]);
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
        {card && status ? (
          <div
            data-slot="message-composer-status"
            className="m-1 mb-0 flex min-w-0 flex-col gap-0.5 rounded-lg bg-row-hover empty:hidden"
          >
            {status}
          </div>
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
              end={end}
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
        <PathLine label={pathLabel} segments={path} className="px-3" />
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
      if (el.disabled) return;
      event.preventDefault();
      lastTouchSubmitRef.current = Date.now();
      if (el.type === "submit" && el.form) {
        el.form.requestSubmit(el);
      } else {
        el.click();
      }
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
      {...props}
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
 * A button that takes the send button's place, such as Stop while a reply runs: a solid square
 * like Send, in a soft wash instead of Send's bright fill, so the slot keeps its size and shape.
 * The tools beside Send (voice input, mention, emoji) are plain quiet IconButtons, washed only
 * under the pointer.
 */
export function MessageComposerAction({
  className,
  ...props
}: Omit<IconButtonProps, "variant" | "size">) {
  return <IconButton {...props} variant="soft" className={className} />;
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
  return (
    <div
      data-slot="composer-status-row"
      className={cn(
        "flex h-8 min-w-0 items-center gap-2 rounded-lg pr-1 pl-2 text-meta text-cream-muted",
      )}
    >
      {props.face ? (
        <span className="flex size-4 shrink-0 items-center justify-center">{props.face}</span>
      ) : Icon ? (
        <Icon aria-hidden className="shrink-0" />
      ) : null}
      {props.label ? <span className="shrink-0">{props.label}</span> : null}
      <OverflowFadeText className="flex-1 text-cream">
        {props.children}
      </OverflowFadeText>
      {props.actions ? (
        <span className="flex shrink-0 items-center gap-0.5">
          <CompactControls>{props.actions}</CompactControls>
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
