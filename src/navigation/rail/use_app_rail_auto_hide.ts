import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

/** Hover intent before the edge opens the rail, so sweeping the pointer past the window edge does nothing. */
export const PEEK_OPEN_DELAY_MS = 90;
/** Grace after the pointer leaves, so overshooting the rail by a few pixels does not slam it shut. */
export const PEEK_HIDE_DELAY_MS = 320;
/** Window after closing during which a stationary synthetic pointerenter on the re-enabled lip is ignored. */
const REENTER_GUARD_MS = 350;

export type AppRailAutoHide = {
  /** The auto-hidden rail is floated back over the content. */
  peeking: boolean;
  lipHandlers: Pick<React.HTMLAttributes<HTMLElement>, "onPointerEnter" | "onPointerLeave">;
  navHandlers: Pick<React.HTMLAttributes<HTMLElement>, "onFocusCapture" | "onBlurCapture">;
};

type Point = { x: number; y: number };

function keyboardFocusIn(rail: HTMLElement): boolean {
  const active = document.activeElement;
  return active instanceof HTMLElement && rail.contains(active) && active.matches(":focus-visible");
}

// Why aria-expanded, not data-state: the rail's menu triggers are also tooltip triggers, and Radix lets the tooltip's
// data-state overwrite the menu's, so an open menu's trigger reads data-state="closed".
// Inbox uses a separate anchored popover whose open state is exposed via aria-pressed.
function railMenuOpen(rail: HTMLElement): boolean {
  return (
    rail.querySelector(
      '[aria-haspopup][aria-expanded="true"], [data-app-rail-item="inbox"][aria-pressed="true"]',
    ) !== null
  );
}

function clearTimer(timerRef: React.RefObject<number | null>): void {
  if (timerRef.current !== null) {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

// Module-level (refs and a state setter in, nothing captured from a render) so the effect that schedules it needs no
// lint suppression, which would make the React Compiler skip the hook.
function scheduleHide(
  hideTimerRef: React.RefObject<number | null>,
  pointerInsideRef: React.RefObject<boolean>,
  pointerInWindowRef: React.RefObject<boolean>,
  closedAtRef: React.RefObject<number>,
  closedPointRef: React.RefObject<Point | null>,
  lastPointRef: React.RefObject<Point | null>,
  railRef: React.RefObject<HTMLElement | null>,
  setPeeking: (peeking: boolean) => void,
): void {
  clearTimer(hideTimerRef);
  hideTimerRef.current = window.setTimeout(() => {
    hideTimerRef.current = null;
    const rail = railRef.current;
    // :hover too, because a rail that slid in under a still pointer may not have had its pointerenter yet —
    // only while the pointer is still inside the window so an off-screen cursor never holds it open.
    if (
      !rail ||
      pointerInsideRef.current ||
      (pointerInWindowRef.current && rail.matches(":hover"))
    ) {
      return;
    }
    // Menus close by many paths, so re-check on the same grace instead of hooking each one.
    if (railMenuOpen(rail) || keyboardFocusIn(rail)) {
      scheduleHide(
        hideTimerRef,
        pointerInsideRef,
        pointerInWindowRef,
        closedAtRef,
        closedPointRef,
        lastPointRef,
        railRef,
        setPeeking,
      );
      return;
    }
    // A control the pointer clicked keeps focus after the rail slides away; drop it so nothing focused sits off-screen.
    const active = document.activeElement;
    if (active instanceof HTMLElement && rail.contains(active)) {
      active.blur();
    }
    closedAtRef.current = Date.now();
    closedPointRef.current = lastPointRef.current;
    setPeeking(false);
  }, PEEK_HIDE_DELAY_MS);
}

/**
 * Dock-style auto-hide for the rail: the left-edge lip opens it after a short hover intent, keyboard focus opens it
 * at once, and it hides once the pointer has left, no menu opened from the rail is still open, and keyboard focus has
 * moved elsewhere. Off, it reports never peeking and does nothing.
 */
export function useAppRailAutoHide(
  autoHide: boolean,
  railRef: React.RefObject<HTMLElement | null>,
): AppRailAutoHide {
  const [peeking, setPeeking] = useState(false);
  const pointerInsideRef = useRef(false);
  const pointerInWindowRef = useRef(true);
  const lastPointRef = useRef<Point | null>(null);
  const closedAtRef = useRef(0);
  const closedPointRef = useRef<Point | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  // Turning auto-hide on from the rail itself keeps the rail out under the pointer; it then hides like a peek once
  // its menu closes and the pointer leaves. Turning it off docks the rail, so there is nothing to peek.
  const [prevAutoHide, setPrevAutoHide] = useState(autoHide);
  if (prevAutoHide !== autoHide) {
    setPrevAutoHide(autoHide);
    setPeeking(autoHide);
  }

  const pointerLeft = useCallback((): void => {
    pointerInsideRef.current = false;
    if (peeking) {
      scheduleHide(
        hideTimerRef,
        pointerInsideRef,
        pointerInWindowRef,
        closedAtRef,
        closedPointRef,
        lastPointRef,
        railRef,
        setPeeking,
      );
    }
  }, [peeking, railRef]);

  useEffect(() => {
    if (!autoHide) {
      pointerInsideRef.current = false;
      pointerInWindowRef.current = true;
    }
    return () => {
      clearTimer(openTimerRef);
      clearTimer(hideTimerRef);
    };
  }, [autoHide]);

  // A peek that opened with the pointer elsewhere (keyboard focus, or turning auto-hide on) still needs a hide check.
  useEffect(() => {
    if (autoHide && peeking && !pointerInsideRef.current) {
      scheduleHide(
        hideTimerRef,
        pointerInsideRef,
        pointerInWindowRef,
        closedAtRef,
        closedPointRef,
        lastPointRef,
        railRef,
        setPeeking,
      );
    }
  }, [autoHide, peeking, railRef]);

  // Native, not React: React's enter/leave follow the fiber tree, so a portaled menu still counts as inside the rail.
  // Also watch the viewport edge and window blur so moving the mouse off-screen cancels a pending open and never
  // glitches the rail open/closed in a loop.
  useEffect(() => {
    const rail = railRef.current;
    if (!autoHide || !rail) {
      return;
    }
    const enter = (event: PointerEvent): void => {
      pointerInWindowRef.current = true;
      pointerInsideRef.current = true;
      lastPointRef.current = { x: event.clientX, y: event.clientY };
      clearTimer(hideTimerRef);
    };
    const leave = (event: PointerEvent): void => {
      lastPointRef.current = { x: event.clientX, y: event.clientY };
      if (event.relatedTarget === null) {
        pointerInWindowRef.current = false;
        clearTimer(openTimerRef);
      }
      pointerLeft();
    };
    const leaveWindow = (): void => {
      pointerInWindowRef.current = false;
      clearTimer(openTimerRef);
      pointerLeft();
    };
    const root = document.documentElement;
    rail.addEventListener("pointerenter", enter);
    rail.addEventListener("pointerleave", leave);
    root.addEventListener("mouseleave", leaveWindow);
    window.addEventListener("blur", leaveWindow);
    return () => {
      rail.removeEventListener("pointerenter", enter);
      rail.removeEventListener("pointerleave", leave);
      root.removeEventListener("mouseleave", leaveWindow);
      window.removeEventListener("blur", leaveWindow);
    };
  }, [autoHide, pointerLeft, railRef]);

  if (!autoHide) {
    return { peeking: false, lipHandlers: {}, navHandlers: {} };
  }

  return {
    peeking,
    lipHandlers: {
      onPointerEnter: (event) => {
        // A drag (text selection, pane or list resize) that crosses the edge is not a request for the rail.
        if (event.buttons !== 0) {
          return;
        }
        const point = { x: event.clientX, y: event.clientY };
        // When the rail closes, the lip flips from pointer-events: none back to auto; ignore the
        // synthetic pointerenter Chromium fires if the cursor stayed stationary on the edge/off-screen.
        const closed = closedPointRef.current;
        if (
          closed &&
          Date.now() - closedAtRef.current < REENTER_GUARD_MS &&
          Math.abs(point.x - closed.x) < 2 &&
          Math.abs(point.y - closed.y) < 2
        ) {
          return;
        }
        lastPointRef.current = point;
        // The edge counts as the rail: the rail slides in under a resting pointer, and hover on a moving element only
        // updates on the next pointer move, so until then the lip is where the pointer is known to be.
        pointerInWindowRef.current = true;
        pointerInsideRef.current = true;
        clearTimer(hideTimerRef);
        clearTimer(openTimerRef);
        openTimerRef.current = window.setTimeout(() => {
          openTimerRef.current = null;
          if (!pointerInWindowRef.current) {
            return;
          }
          setPeeking(true);
        }, PEEK_OPEN_DELAY_MS);
      },
      // Fires when the pointer leaves the lip (either moving onto the newly opened rail or exiting the edge).
      onPointerLeave: (event) => {
        lastPointRef.current = { x: event.clientX, y: event.clientY };
        clearTimer(openTimerRef);
        if (event.relatedTarget instanceof Node && railRef.current?.contains(event.relatedTarget)) {
          return;
        }
        if (event.relatedTarget === null) {
          pointerInWindowRef.current = false;
        }
        pointerLeft();
      },
    },
    navHandlers: {
      onFocusCapture: (event) => {
        // Only keyboard focus (Tab, F6, roving) pulls the rail out; programmatic focus recovery after a click does not.
        // React also bubbles focus from portaled menus and dialogs opened from the rail; those must not pull it out.
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          railRef.current?.contains(target) &&
          target.matches(":focus-visible")
        ) {
          clearTimer(hideTimerRef);
          setPeeking(true);
        }
      },
      onBlurCapture: () => {
        if (peeking && !pointerInsideRef.current) {
          scheduleHide(
            hideTimerRef,
            pointerInsideRef,
            pointerInWindowRef,
            closedAtRef,
            closedPointRef,
            lastPointRef,
            railRef,
            setPeeking,
          );
        }
      },
    },
  };
}
