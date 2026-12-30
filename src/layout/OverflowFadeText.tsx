import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "../class_names";
import { Tooltip, type TooltipSide } from "../overlays/Tooltip";
import { scrollLongText } from "./scroll_long_text";

/** The elements a label can be. A label is one line of text, or two with `lines={2}`. */
export type OverflowFadeElement =
  | "span"
  | "div"
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "li"
  | "dt"
  | "dd"
  | "label"
  | "td"
  | "th"
  | "strong"
  | "em"
  | "small"
  | "code"
  | "time"
  | "figcaption"
  | "legend"
  | "summary"
  | "ul"
  | "ol"
  | "blockquote";

export interface OverflowFadeTextProps extends HTMLAttributes<HTMLElement> {
  /** The element to render. Defaults to `span`, laid out as a block so it can clip. */
  as?: OverflowFadeElement;
  /** With `as="time"`: the machine-readable moment it shows. */
  dateTime?: string;
  /**
   * Shows the whole text in a tooltip, only while it doesn't fit. `true` uses the label's own
   * text; a string is shown instead, for a label whose children aren't plain text.
   */
  full?: boolean | string;
  /**
   * Which side of the label that tooltip opens on. Defaults to top, flipping when there's no room;
   * a label in a bar along the window's top, such as a tab, opens beside it so the tooltip never
   * drops over a native page under the bar.
   */
  fullSide?: TooltipSide;
  /**
   * How many lines the text may take before its last line fades (1, 2 or 3, such as a card's
   * title). Text over more than one line wraps between words; a caller's `whitespace-pre-wrap`
   * keeps its own line breaks.
   */
  lines?: number;
  /**
   * While the pointer or keyboard focus is on its row, one line that doesn't fit glides to its end
   * and back, so a name in a narrow list can be read whole. A sidebar's `NavRowLabel` does it.
   */
  scroll?: boolean;
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}

const layoutClass = (lines: number) =>
  lines === 1
    ? "block min-w-0 overflow-hidden whitespace-nowrap"
    : lines === 2
      ? "block min-w-0 overflow-hidden whitespace-normal [overflow-wrap:anywhere] max-h-[2lh]"
      : lines === 3
        ? "block min-w-0 overflow-hidden whitespace-normal [overflow-wrap:anywhere] max-h-[3lh]"
        : "block min-w-0 overflow-hidden whitespace-normal [overflow-wrap:anywhere]";
const fadeClass = (lines: number) =>
  lines === 1 ? "fade-end" : lines === 2 ? "fade-end-2" : "fade-end-lines";

/**
 * Long text (names, models, paths) shortens with a fade at its end, never an ellipsis.
 * The fade appears only while the text doesn't fit, and follows the label as its box or text
 * changes, and as the phone's Bold Text or text size changes the type under it. This is the
 * default for every label in shared components. Every label shares one ResizeObserver, and plain
 * text is measured again only when it changes, so long lists of them stay cheap.
 */
export function OverflowFadeText({
  as: Tag = "span",
  className,
  children,
  full,
  fullSide,
  lines = 1,
  scroll = false,
  ref,
  ...props
}: OverflowFadeTextProps) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [text, setText] = useState("");

  const attach = useCallback(
    (node: HTMLElement | null) => {
      elementRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const measure = useCallback(() => {
    const element = elementRef.current;
    if (!element) return;
    const next =
      lines > 1
        ? element.scrollHeight > element.clientHeight + 1
        : element.scrollWidth > element.clientWidth + 1;
    setOverflowing((current) => (current === next ? current : next));
    if (full === true && next) setText(element.textContent ?? "");
  }, [lines, full]);

  const tooltip = typeof full === "string" ? full : full ? text : "";
  // Its tooltip wraps the label, which gives it a new element: that one is watched from then on.
  const wrapped = overflowing && tooltip !== "";
  const plain = typeof children === "string" || typeof children === "number";

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const stopResize = watchSize(element, measure);
    if (!sizeObserved()) measure();
    if (plain || typeof MutationObserver === "undefined") return stopResize;
    const mutations = new MutationObserver(measure);
    mutations.observe(element, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => {
      stopResize();
      mutations.disconnect();
    };
  }, [Tag, measure, plain, wrapped]);

  const measured = useRef<{ element: HTMLElement | null; children: ReactNode }>(
    {
      element: null,
      children: undefined,
    },
  );
  useLayoutEffect(() => {
    const element = elementRef.current;
    const last = measured.current;
    measured.current = { element, children };
    if (!element || last.element !== element) return;
    if (plain) {
      if (last.children === children) return;
      measure();
      return;
    }
    // Non-plain children are already tracked by the MutationObserver in the effect above.
    // Only fall back to synchronous measurement when MutationObserver is unavailable.
    if (typeof MutationObserver === "undefined") measure();
  }, [Tag, children, plain, measure, wrapped]);

  const scrolls = scroll && overflowing && lines === 1;
  useEffect(() => {
    if (scrolls && elementRef.current) return scrollLongText(elementRef.current);
  }, [Tag, plain ? children : null, scrolls]);

  const label = (
    <Tag
      {...props}
      ref={attach}
      className={cn(
        layoutClass(lines),
        className,
        overflowing && fadeClass(lines),
      )}
      style={
        lines > 2 ? { maxHeight: `${lines}lh`, ...props.style } : props.style
      }
      data-text-overflowing={overflowing ? "true" : "false"}
    >
      {children}
    </Tag>
  );

  if (!wrapped) return label;
  return (
    <Tooltip content={tooltip} side={fullSide}>
      {label}
    </Tooltip>
  );
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as RefObject<T | null>).current = value;
}

const sizeWatchers = new Map<Element, () => void>();
let sizeObserver: ResizeObserver | null = null;
const labels = new Set<() => void>();
const textRoles = [
  "micro",
  "caption",
  "meta",
  "control",
  "body",
  "page",
  "title",
  "display",
];
let textLook = "";
let textLookObserver: MutationObserver | null = null;
let textLookFrame = 0;

function sizeObserved() {
  return typeof ResizeObserver !== "undefined";
}

function readTextLook(root: HTMLElement) {
  const bold = root.hasAttribute("data-bold-text") ? "bold" : "";
  return [
    bold,
    ...textRoles.map((role) => root.style.getPropertyValue(`--text-${role}`)),
  ].join("|");
}

function measureAgain() {
  textLookFrame = 0;
  for (const update of [...labels]) update();
}

function followTextLook() {
  if (textLookObserver || typeof MutationObserver === "undefined") return;
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  textLook = readTextLook(root);
  textLookObserver = new MutationObserver(() => {
    const next = readTextLook(root);
    if (next === textLook) return;
    textLook = next;
    if (textLookFrame) return;
    if (typeof requestAnimationFrame === "undefined") measureAgain();
    else textLookFrame = requestAnimationFrame(measureAgain);
  });
  textLookObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-bold-text", "style"],
  });
}

function watchLabel(update: () => void) {
  labels.add(update);
  followTextLook();
  return () => {
    labels.delete(update);
  };
}

function watchSize(element: HTMLElement, update: () => void) {
  const stopLabel = watchLabel(update);
  if (typeof ResizeObserver === "undefined") {
    window.addEventListener("resize", update);
    return () => {
      stopLabel();
      window.removeEventListener("resize", update);
    };
  }
  sizeObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) sizeWatchers.get(entry.target)?.();
  });
  sizeWatchers.set(element, update);
  sizeObserver.observe(element);
  return () => {
    stopLabel();
    if (sizeWatchers.get(element) === update) sizeWatchers.delete(element);
    sizeObserver?.unobserve(element);
  };
}
