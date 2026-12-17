import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../class_names";
import { haptic } from "../gestures/haptics";
import { prefersReducedMotion } from "../gestures/motion";
import { usePan } from "../gestures/recognizers";
import { springPath, springs } from "../gestures/spring";
import { useTouch } from "../lib/FormFactor";
import { controlFrame } from "./control_frame";
import { renderIcon, type IconSource } from "../layout/ActionBar";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { Tooltip } from "../overlays/Tooltip";

export type ChoiceGroupOption<T extends string> = {
  value: T;
  /** Shown as the text, or as the tooltip and accessible name when `iconOnly`. */
  label: string;
  icon?: IconSource;
  /** Shows only the icon; the label becomes its tooltip. Needs `icon`. */
  iconOnly?: boolean;
  disabled?: boolean;
  /** Why a disabled option can't be chosen, shown in its tooltip. */
  reason?: string;
  /**
   * The shortcut that picks it, as it reads ("⌘1"), shown after the label in its tooltip while
   * shortcut hints are on. A text option with a shortcut gets a tooltip for it.
   */
  shortcut?: string;
};

export type ChoiceGroupProps<T extends string> = {
  /** Accessible name of the group. */
  label: string;
  value: T;
  options: ReadonlyArray<ChoiceGroupOption<T>>;
  onChange: (value: T) => void;
  /** sm 27, md 36 (default). The track is inside that height. */
  size?: "sm" | "md";
  disabled?: boolean;
  /** Stretch the options to fill the row in equal parts; long labels then fade. */
  fill?: boolean;
  /**
   * The track's look: `outline` (default) is the search field's own fill with no edge, the options
   * set 2.25px in from it with a button's padding and the chosen one in the pressed wash, so it sits
   * in a bar beside a search field and icon buttons as one of them. `well` is a faint wash with no
   * inset and 2.25px between the options, the chosen option a stronger wash filling its whole height
   * with the track's own corners, and every icon in the text color, for a few icon-only choices
   * that stand apart from a bar's buttons. `bare` has no track at all: each option is a tab of its own at the control's full
   * height, muted until hovered, the chosen one on the pressed wash, for a page's views in its bar
   * (List, Board, Calendar, Timeline) with their icons beside their words. `tabs` is a full-width
   * strip of pull tabs resting on a bottom hairline: the chosen tab rises out of the page with
   * rounded top corners and a top-and-sides hairline that opens into the work below it, as GitHub
   * Projects' view tabs do. `grid` places bare choices in two columns for a narrow panel.
   */
  track?: "outline" | "well" | "bare" | "tabs" | "grid";
  /** Layout only: margins or alignment. */
  className?: string;
};

const trackSize = controlFrame;

const itemSize = {
  sm: "rounded-sm px-(--ui-icon-inset)",
  md: "rounded-md px-(--ui-bar-inset)",
} as const;

const iconOnlySize = { sm: "w-5 px-0", md: "w-7 px-0" } as const;

const wellItemSize = { sm: "rounded-md px-(--ui-icon-inset)", md: "rounded-lg px-(--ui-bar-inset)" } as const;
const wellIconOnlySize = { sm: "w-8 px-0", md: "w-10 px-0" } as const;

const bareItemSize = { sm: "rounded-md px-(--ui-icon-inset)", md: "rounded-md px-(--ui-bar-inset) gap-(--ui-row-gap)" } as const;
const tabsItemSize = { sm: "h-7 rounded-t-md px-(--ui-control-inset) gap-(--ui-control-gap)", md: "h-8 rounded-t-md px-(--ui-bar-inset) gap-(--ui-row-gap)" } as const;

type ThumbPlace = { left: number; top: number; width: number; height: number };

function radios(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
}

function radioAt(root: HTMLElement, x: number): HTMLElement | null {
  let nearest: HTMLElement | null = null;
  let distance = Infinity;
  for (const radio of radios(root)) {
    if (radio.hasAttribute("disabled") || radio.dataset.disabled !== undefined) continue;
    const box = radio.getBoundingClientRect();
    if (x >= box.left && x <= box.right) return radio;
    const away = Math.min(Math.abs(x - box.left), Math.abs(x - box.right));
    if (away < distance) {
      distance = away;
      nearest = radio;
    }
  }
  return nearest;
}

function slideThumb(thumb: HTMLElement, from: ThumbPlace | null, to: ThumbPlace) {
  thumb.style.left = `${to.left}px`;
  thumb.style.top = `${to.top}px`;
  thumb.style.width = `${to.width}px`;
  thumb.style.height = `${to.height}px`;
  if (!from || to.width === 0 || typeof thumb.animate !== "function" || prefersReducedMotion()) return;
  if (from.left === to.left && from.width === to.width) return;
  const shift = springPath(springs.snappy, from.left - to.left, 0, 0, { delta: 0.5, speed: 10 });
  const stretch = springPath(springs.snappy, from.width / to.width, 1, 0, { delta: 0.002, speed: 0.02 });
  const frames = Math.max(shift.values.length, stretch.values.length);
  const keyframes: Keyframe[] = [];
  for (let index = 0; index < frames; index += 1) {
    const x = shift.values[Math.min(index, shift.values.length - 1)];
    const scale = stretch.values[Math.min(index, stretch.values.length - 1)];
    keyframes.push({ transform: `translateX(${x}px) scaleX(${scale})` });
  }
  thumb.animate(keyframes, {
    duration: Math.max(shift.duration, stretch.duration) * 1000,
    easing: "linear",
  });
}

/**
 * The one segmented control: mutually exclusive choices on a track, such as a view mode or
 * Month/Agenda. It is a radio group, so the chosen option is the tab stop and arrow keys, Home and
 * End move the choice. The whole control, track included, is one control height, so it lines up
 * with buttons in the same row.
 *
 * On a touch screen the chosen one's fill slides between options on a spring, and a finger dragged
 * across the track carries the choice with it, a detent haptic for each option crossed, picking
 * the one it is let go over.
 *
 * ```tsx
 * <ChoiceGroup label="Calendar view" value={view} onChange={setView}
 *   options={[{ value: "month", label: "Month" }, { value: "agenda", label: "Agenda" }]} />
 * ```
 */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
  disabled,
  fill = false,
  track = "outline",
  className,
}: ChoiceGroupProps<T>) {
  const touch = useTouch();
  const sliding = touch && (track === "outline" || track === "well");
  const rootRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const placed = useRef<ThumbPlace | null>(null);
  const dragged = useRef<T | null>(null);
  const [dragValue, setDragValue] = useState<T | null>(null);
  const shown = dragValue ?? value;
  useLayoutEffect(() => {
    const root = rootRef.current;
    const thumb = thumbRef.current;
    if (!sliding || !root || !thumb) {
      placed.current = null;
      return;
    }
    const place = () => {
      const chosen = radios(root).find((radio) => radio.getAttribute("value") === shown);
      if (!chosen) {
        thumb.style.width = "0px";
        placed.current = null;
        return;
      }
      const next = {
        left: chosen.offsetLeft,
        top: chosen.offsetTop,
        width: chosen.offsetWidth,
        height: chosen.offsetHeight,
      };
      thumb.style.borderRadius = getComputedStyle(chosen).borderRadius;
      return next;
    };
    const next = place();
    if (next) {
      slideThumb(thumb, placed.current, next);
      placed.current = next;
    }
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const again = place();
      if (!again) return;
      slideThumb(thumb, null, again);
      placed.current = again;
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [sliding, shown, options, size, fill]);
  const follow = (x: number) => {
    const root = rootRef.current;
    if (!root) return;
    const radio = radioAt(root, x);
    const picked = radio?.getAttribute("value") as T | null | undefined;
    if (!picked || picked === (dragged.current ?? value)) return;
    dragged.current = picked;
    setDragValue(picked);
    haptic("detent");
  };
  usePan(rootRef, {
    axis: "x",
    enabled: sliding && !disabled,
    onStart: ({ x }) => follow(x),
    onMove: ({ x }) => follow(x),
    onEnd: ({ cancelled }) => {
      const picked = dragged.current;
      dragged.current = null;
      setDragValue(null);
      if (!cancelled && picked && picked !== value) onChange(picked);
    },
  });
  return (
    <RadioGroupPrimitive.Root
      ref={rootRef}
      value={shown}
      disabled={disabled}
      orientation={track === "grid" ? undefined : "horizontal"}
      aria-label={label}
      data-slot="choice-group"
      data-size={size}
      className={cn(
        "min-w-0 shrink-0",
        track === "grid" ? "grid grid-cols-2 gap-1" : "flex",
        track === "tabs" && "w-full items-end gap-0.5 border-b border-charcoal-border px-3",
        track !== "grid" && track !== "tabs" && [
          "items-stretch gap-0.5",
          track === "well" && "bg-row-hover",
          track === "outline" && "bg-cream/5 p-0.5",
          trackSize[size],
          fill ? "w-full" : "w-fit",
        ],
        sliding && "relative",
        disabled && "opacity-50",
        className,
      )}
      onValueChange={(next) => onChange(next as T)}
      onKeyDown={(event) => {
        if (disabled || (event.key !== "Home" && event.key !== "End")) return;
        const available = options.filter((option) => !option.disabled);
        const edge = event.key === "Home" ? available[0] : available[available.length - 1];
        if (edge && edge.value !== value) onChange(edge.value);
      }}
    >
      {sliding ? (
        <span
          ref={thumbRef}
          aria-hidden="true"
          data-slot="choice-group-thumb"
          className="pointer-events-none absolute origin-left bg-control-active"
        />
      ) : null}
      {options.map((option) => {
        const iconOnly = Boolean(option.iconOnly && option.icon);
        const item = (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            data-icon-only={iconOnly || undefined}
            aria-label={iconOnly ? option.label : undefined}
            className={cn(
              "inline-flex min-w-0 items-center justify-center gap-(--ui-control-gap) whitespace-nowrap",
              "cursor-pointer text-control font-medium outline-none select-none",
              track === "well" ? "text-cream" : "text-cream-muted",
              "hover:bg-control-hover hover:text-cream",
              "focus-visible:bg-control-hover focus-visible:text-cream",
              track === "tabs"
                ? [
                    "relative -mb-px border border-b-0 border-transparent",
                    "aria-checked:border-charcoal-border aria-checked:bg-charcoal-bg aria-checked:text-cream-bright",
                    "aria-checked:hover:bg-charcoal-bg",
                  ]
                : sliding
                  ? "relative aria-checked:text-cream-bright"
                  : [
                      "aria-checked:bg-control-active aria-checked:text-cream-bright",
                      "aria-checked:hover:bg-control-active",
                    ],
              "disabled:pointer-events-none disabled:opacity-50",
              "[&_svg]:pointer-events-none [&_svg]:shrink-0",
              size === "sm"
                ? "[&_svg:not([class*='size-'])]:size-(--ui-icon-compact)"
                : "[&_svg:not([class*='size-'])]:size-(--ui-icon)",
              track === "grid"
                ? [trackSize[size], "justify-start px-(--ui-bar-inset) gap-(--ui-row-gap)", touch && "min-h-(--touch-hit)"]
                : track === "well"
                  ? wellItemSize[size]
                  : track === "bare"
                    ? bareItemSize[size]
                    : track === "tabs"
                      ? tabsItemSize[size]
                      : itemSize[size],
              iconOnly && (track === "well" ? wellIconOnlySize[size] : iconOnlySize[size]),
              fill && !iconOnly && "flex-1 basis-0",
              touch && fill && !iconOnly && "px-1.5",
            )}
          >
            {renderIcon(option.icon)}
            {iconOnly ? null : <OverflowFadeText>{option.label}</OverflowFadeText>}
          </RadioGroupPrimitive.Item>
        );
        if (option.disabled && option.reason)
          return (
            <Tooltip key={option.value} content={option.reason}>
              <span className={cn("flex min-w-0 cursor-not-allowed", fill && !iconOnly && "flex-1 basis-0")}>
                {item}
              </span>
            </Tooltip>
          );
        if (iconOnly || option.shortcut)
          return (
            <Tooltip key={option.value} content={option.label} shortcut={option.shortcut}>
              {item}
            </Tooltip>
          );
        return item;
      })}
    </RadioGroupPrimitive.Root>
  );
}
