import { useEffect, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";

import { cn } from "../class_names";
import { Text } from "../display/Text";
import { MistyMark } from "../icons/MistyMark";

export interface BackdropIdleOverlayProps {
  /** Whether the screensaver is currently active. Defaults to true. */
  open?: boolean;
  /** Quiet prompt pinned at the bottom of the screensaver. Defaults to "Click anywhere to enter". */
  label?: string;
  /** Optional scene rendered as the main body of the screensaver (e.g. the live Office floor plan). */
  children?: ReactNode;
  /** Optional quiet status readout shown beside the clock/date header when `children` is present. */
  status?: ReactNode;
  /** Called when the user clicks or presses a key to wake the app. */
  onResume: () => void;
  className?: string;
  style?: CSSProperties;
}

const FADE_MS = 350;

function formatClock(now: Date) {
  return {
    time: now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    date: now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }),
  };
}

/**
 * Full-window minimalist screensaver shown when a looping background video pauses for idle or
 * power saving: a flat workspace canvas with Misty's mark doing subtle playful movements, the
 * current time and date, and a quiet click-anywhere prompt. Fades purely with opacity using
 * Misty's startup timing (`350ms cubic-bezier(0.4, 0, 0.2, 1)`) and absorbs the full wake click
 * so nothing underneath shifts or activates.
 */
export function BackdropIdleOverlay(props: BackdropIdleOverlayProps) {
  const open = props.open ?? true;
  const label = props.label ?? "Click anywhere to enter";
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    if (open) {
      setMounted(true);
      let frame2: number | null = null;
      const frame1 = window.requestAnimationFrame(() => {
        frame2 = window.requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        window.cancelAnimationFrame(frame1);
        if (frame2 !== null) window.cancelAnimationFrame(frame2);
      };
    }

    setVisible(false);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setMounted(false), reduced ? 0 : FADE_MS + 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    let intervalId: number | null = null;
    const sync = () => setClock(formatClock(new Date()));
    sync();
    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1_000 - now.getMilliseconds() + 50;
    const timeoutId = window.setTimeout(() => {
      sync();
      intervalId = window.setInterval(sync, 60_000);
    }, Math.max(50, msToNextMinute));
    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [mounted]);

  if (!mounted) return null;

  const swallowPointer = (event: SyntheticEvent) => {
    if (!open) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const hasScene = Boolean(props.children);
  const content = (
    <div
      role="button"
      tabIndex={open ? 0 : -1}
      aria-label={label}
      aria-hidden={!open || undefined}
      data-slot="backdrop-idle-overlay"
      data-state={visible ? "open" : "closed"}
      style={props.style}
      className={cn(
        "app-pages-root fixed inset-0 layer-blocking-popup flex flex-col items-center justify-between select-none outline-none",
        hasScene ? "px-6 pt-7 pb-6" : "px-6 py-8",
        "bg-charcoal-workspace [contain:layout_paint_style] [transform:translateZ(0)]",
        "transition-opacity duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
        visible ? "cursor-pointer opacity-100" : "pointer-events-none opacity-0",
        props.className,
      )}
      onPointerDown={swallowPointer}
      onPointerUp={swallowPointer}
      onMouseDown={swallowPointer}
      onMouseUp={swallowPointer}
      onClick={(event) => {
        if (!open) return;
        event.preventDefault();
        event.stopPropagation();
        props.onResume();
      }}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Enter" || event.key === " " || event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          props.onResume();
        }
      }}
    >
      {hasScene ? (
        <>
          <div className="flex w-full shrink-0 flex-col items-center justify-center gap-1 px-4 text-center">
            <span className="text-[3.25rem] leading-none font-light tracking-tight text-cream-bright tabular-nums">
              {clock.time}
            </span>
            <Text as="span" bare size="body" tone="muted" className="tracking-wide opacity-80">
              {clock.date}
            </Text>
          </div>

          <div
            className={cn(
              "flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden transition-opacity duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
              visible ? "opacity-100" : "opacity-0",
            )}
          >
            {props.children}
          </div>
        </>
      ) : (
        <>
          <div className="h-5 shrink-0" aria-hidden="true" />

          <div
            className={cn(
              "flex flex-col items-center gap-5 transition-opacity duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
              visible ? "opacity-100" : "opacity-0",
            )}
          >
            <div className="misty-screensaver-mark flex items-center justify-center text-cream-bright">
              <MistyMark size={64} strokeWidth={26} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-display font-light tracking-tight text-cream tabular-nums">
                {clock.time}
              </span>
              <Text as="span" bare size="caption" tone="muted" className="tracking-wide opacity-75">
                {clock.date}
              </Text>
            </div>
          </div>
        </>
      )}

      <Text
        as="span"
        bare
        size="caption"
        tone="muted"
        className={cn(
          "shrink-0 tracking-wide transition-opacity duration-[350ms] delay-75 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
          visible ? "opacity-75" : "opacity-0",
        )}
      >
        {label}
      </Text>
    </div>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
