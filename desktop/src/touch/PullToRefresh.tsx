import * as React from "react";
import { Loader2 } from "lucide-react";

import { cn } from "../classNames";
import { haptic } from "../gestures/haptics";
import { usePan } from "../gestures/recognizers";
import { rubberBand } from "@misty-ui/shared/gestures/spring";
import { useTouch } from "../lib/FormFactor";

const PULL_THRESHOLD = 52;
const MAX_PULL = 140;

export type PullToRefreshProps = {
  /** Called when the person pulls past the threshold and lets go. */
  onRefresh: () => void | Promise<void>;
  /** Whether a refresh is already running. */
  refreshing?: boolean;
  /** Disables pull-to-refresh (desktop disables it automatically). */
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * Pull-to-refresh wrapper for scrollable touch lists (Spaces, a Space's channels, Computers,
 * thread lists). Only activates when the scroll container is at its top, animates with `transform`
 * only, and plays `threshold` / `threshold-off` haptics as the pull crosses the trigger line.
 * Renders its children untouched on desktop.
 */
export function PullToRefresh({
  onRefresh,
  refreshing = false,
  disabled = false,
  className,
  children,
}: PullToRefreshProps) {
  const touch = useTouch();
  const root = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const indicator = React.useRef<HTMLDivElement>(null);
  const [busy, setBusy] = React.useState(false);
  const active = refreshing || busy;
  const armed = React.useRef(false);
  const pulled = React.useRef(0);

  const setPull = React.useCallback((px: number) => {
    pulled.current = px;
    if (content.current) {
      content.current.style.transform = px > 0 ? `translate3d(0, ${px}px, 0)` : "";
    }
    if (indicator.current) {
      indicator.current.style.opacity = px > 4 ? String(Math.min(1, px / PULL_THRESHOLD)) : "0";
      indicator.current.style.transform = `translate3d(0, ${Math.min(px * 0.5, 36)}px, 0)`;
    }
  }, []);

  usePan(root, {
    axis: "y",
    enabled: touch && !disabled && !active,
    canStart({ dy }) {
      if (dy <= 0) return false;
      const el = root.current;
      return Boolean(el && el.scrollTop <= 0);
    },
    onStart() {
      armed.current = false;
    },
    onMove({ dy }) {
      const distance = dy > 0 ? rubberBand(dy, MAX_PULL) : 0;
      setPull(distance);
      const nextArmed = distance >= PULL_THRESHOLD;
      if (nextArmed !== armed.current) {
        armed.current = nextArmed;
        haptic(nextArmed ? "threshold" : "threshold-off");
      }
    },
    onEnd({ cancelled }) {
      const trigger = !cancelled && armed.current;
      armed.current = false;
      setPull(0);
      if (!trigger) return;
      const result = onRefresh();
      if (result && typeof (result as Promise<void>).finally === "function") {
        setBusy(true);
        void (result as Promise<void>).finally(() => setBusy(false));
      }
    },
  });

  if (!touch) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={root} data-slot="pull-to-refresh" className={cn("relative overflow-y-auto", className)}>
      <div
        ref={indicator}
        data-slot="pull-to-refresh-indicator"
        aria-hidden={!active}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center py-2 text-cream-muted opacity-0 transition-opacity duration-150"
        style={active ? { opacity: 1 } : undefined}
      >
        <Loader2 className={cn("size-4", active && "animate-spin")} />
      </div>
      <div ref={content} data-slot="pull-to-refresh-content">
        {children}
      </div>
    </div>
  );
}
