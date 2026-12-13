import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "../class_names";
import { haptic } from "../gestures/haptics";
import { createMover, prefersReducedMotion, type Mover } from "../gestures/motion";
import { usePan } from "../gestures/recognizers";
import { project, rubberBand } from "../gestures/spring";
import { renderIcon, type IconSource } from "../layout/ActionBar";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { Pressable } from "./Pressable";
import { RowControls } from "./RowContext";

/**
 * One action a swipe reveals: its label (under its glyph), what it does, and `danger` only for one
 * that deletes, which still asks first through the usual dialog.
 */
export type SwipeAction = {
  id?: string;
  label: string;
  icon?: IconSource;
  tone?: "neutral" | "danger";
  onSelect: () => void;
};

/** The actions a row's swipes reveal, from its start (`leading`) and its end (`trailing`). */
export type SwipeActions = {
  leading?: readonly SwipeAction[];
  trailing?: readonly SwipeAction[];
};

const SwipeTrayContext = React.createContext<HTMLElement | null | undefined>(undefined);

let openRow: { close: () => void } | null = null;

const fullSwipe = 0.6;

function ActionButton({
  action,
  onRun,
}: {
  action: SwipeAction;
  onRun: (action: SwipeAction) => void;
}) {
  return (
    <Pressable
      data-slot="swipe-row-action"
      data-tone={action.tone ?? "neutral"}
      className={cn(
        "flex h-full w-14 shrink-0 flex-col items-center justify-center gap-0.5 px-1",
        "text-caption",
        action.tone === "danger"
          ? "bg-danger-wash text-danger"
          : "bg-control-active text-cream-bright",
      )}
      onClick={() => onRun(action)}
    >
      {renderIcon(action.icon, "size-4")}
      <OverflowFadeText className="max-w-full">{action.label}</OverflowFadeText>
    </Pressable>
  );
}

/**
 * A row whose actions a sideways swipe reveals, as iOS's lists do: the row follows the finger and
 * rests open on its `leading` or `trailing` actions, a full swipe past most of its width runs the
 * first action (with a haptic as it passes the point), and a tap anywhere else closes it; one row
 * is open at a time. It waits for the stack's swipe back from the screen's edge. A row's own
 * buttons (`RowTools` with `reveal` hover or cover) land in its trailing side on their own, since a
 * touch screen has no hover. Only on touch: on a computer the same actions are the row's tools and
 * its ⋯, and shared rows (`ListRow`, `TaskRow`, `PersonRow`, `ThreadListCard`) wrap themselves in it
 * through their `swipe` prop. Its actions stay in reach without the swipe: after the row, in reading
 * order, for a screen reader or a keyboard, and focusing one slides its side open; Escape shuts it.
 */
export function SwipeRow({
  leading = [],
  trailing = [],
  disabled,
  className,
  children,
}: SwipeActions & {
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const rowRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const leadingRef = React.useRef<HTMLDivElement | null>(null);
  const trailingRef = React.useRef<HTMLDivElement | null>(null);
  const [tray, setTray] = React.useState<HTMLElement | null>(null);
  const mover = React.useRef<Mover | null>(null);
  const from = React.useRef(0);
  const armed = React.useRef(false);
  const [open, setOpen] = React.useState<"leading" | "trailing" | null>(null);
  const self = React.useRef<{ close: () => void }>({ close: () => {} });

  React.useLayoutEffect(() => {
    if (trackRef.current) mover.current = createMover(trackRef.current);
    return () => mover.current?.stop();
  }, []);

  const widths = () => ({
    row: rowRef.current?.offsetWidth ?? 0,
    leading: leadingRef.current?.offsetWidth ?? 0,
    trailing: trailingRef.current?.offsetWidth ?? 0,
  });

  const settle = React.useCallback((x: number, velocity = 0) => {
    const track = trackRef.current;
    void mover.current?.animate({ x }, { spring: "snappy", velocity: { x: velocity } }).then(() => {
      if (x === 0 && track && mover.current?.get().x === 0) track.style.transform = "";
    });
  }, []);

  const close = React.useCallback(() => {
    settle(0);
    setOpen(null);
    if (openRow === self.current) openRow = null;
  }, [settle]);
  self.current.close = close;

  const run = React.useCallback(
    (action: SwipeAction) => {
      close();
      action.onSelect();
    },
    [close],
  );

  React.useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const inActions =
        (leadingRef.current?.contains(target) ?? false) ||
        (trailingRef.current?.contains(target) ?? false);
      if (inActions) return;
      close();
      if (rowRef.current?.contains(target)) {
        const swallow = (click: MouseEvent) => {
          click.preventDefault();
          click.stopPropagation();
        };
        window.addEventListener("click", swallow, {
          capture: true,
          once: true,
        });
        window.setTimeout(() => window.removeEventListener("click", swallow, true), 400);
      }
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open, close]);

  const hasLeading = leading.length > 0;
  const trailingNow = () => trailing.length > 0 || (tray?.childElementCount ?? 0) > 0;

  const reveal = React.useRef((_side: "leading" | "trailing") => {});
  reveal.current = (side) => {
    if (open === side) return;
    if (openRow && openRow !== self.current) openRow.close();
    const size = widths();
    settle(side === "leading" ? size.leading : -size.trailing);
    setOpen(side);
    openRow = self.current;
  };

  React.useEffect(() => {
    const leadingSide = leadingRef.current;
    const trailingSide = trailingRef.current;
    const showLeading = () => reveal.current("leading");
    const showTrailing = () => reveal.current("trailing");
    leadingSide?.addEventListener("focusin", showLeading);
    trailingSide?.addEventListener("focusin", showTrailing);
    return () => {
      leadingSide?.removeEventListener("focusin", showLeading);
      trailingSide?.removeEventListener("focusin", showTrailing);
    };
  }, []);

  usePan(trackRef, {
    axis: "x",
    name: "swipe-row",
    requireFail: ["edge-back"],
    enabled: !disabled,
    prepare: leading.length > 0 || trailing.length > 0 ? "threshold" : undefined,
    canStart: ({ dx }) => open !== null || (dx < 0 ? trailingNow() : hasLeading),
    onStart: () => {
      if (openRow && openRow !== self.current) openRow.close();
      from.current = mover.current?.get().x ?? 0;
      armed.current = false;
    },
    onMove: ({ dx }) => {
      const size = widths();
      let x = from.current + dx;
      if (x > 0 && !hasLeading) x = rubberBand(x, size.row);
      if (x < 0 && !trailingNow()) x = rubberBand(x, size.row);
      if (x > size.row) x = size.row + rubberBand(x - size.row, size.row);
      if (x < -size.row) x = -size.row + rubberBand(x + size.row, size.row);
      mover.current?.set({ x });
      const first = x > 0 ? leading[0] : trailing[0];
      const past = first !== undefined && Math.abs(x) > size.row * fullSwipe;
      if (past !== armed.current) {
        armed.current = past;
        haptic(past ? "threshold" : "threshold-off");
      }
    },
    onEnd: ({ vx, cancelled }) => {
      const size = widths();
      const x = mover.current?.get().x ?? 0;
      const velocity = prefersReducedMotion() ? 0 : vx;
      const flung = x + (cancelled ? 0 : project(vx, 0.99));
      const flick =
        !cancelled && Math.sign(vx) === Math.sign(x) && Math.abs(flung) > size.row * fullSwipe;
      if (!cancelled && (armed.current || flick)) {
        const action = x > 0 ? leading[0] : trailing[0];
        if (action && !armed.current) haptic("threshold");
        armed.current = false;
        if (action) {
          const off = Math.sign(x) * size.row;
          void mover.current
            ?.animate({ x: off }, { spring: "snappy", velocity: { x: velocity } })
            .then(() => {
              run(action);
            });
          return;
        }
      }
      const landing = flung;
      if (landing < -size.trailing / 2 && trailingNow()) {
        settle(-size.trailing, velocity);
        setOpen("trailing");
        openRow = self.current;
      } else if (landing > size.leading / 2 && hasLeading) {
        settle(size.leading, velocity);
        setOpen("leading");
        openRow = self.current;
      } else {
        settle(0, velocity);
        setOpen(null);
        if (openRow === self.current) openRow = null;
      }
    },
  });

  return (
    <div
      ref={rowRef}
      data-slot="swipe-row"
      data-open={open ?? undefined}
      className={cn("relative overflow-hidden", className)}
      onBlur={(event) => {
        if (open && !rowRef.current?.contains(event.relatedTarget as Node | null)) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        const inActions =
          (leadingRef.current?.contains(event.target as Node) ?? false) ||
          (trailingRef.current?.contains(event.target as Node) ?? false);
        if (!inActions) return;
        event.stopPropagation();
        close();
        const back = Array.from(
          trackRef.current?.querySelectorAll<HTMLElement>(
            "[tabindex], button, a[href], input, textarea",
          ) ?? [],
        ).find(
          (element) =>
            !leadingRef.current?.contains(element) && !trailingRef.current?.contains(element),
        );
        back?.focus();
      }}
    >
      <div ref={trackRef} data-slot="swipe-row-track" className="relative">
        <SwipeTrayContext.Provider value={tray}>{children}</SwipeTrayContext.Provider>
        <div
          ref={leadingRef}
          data-slot="swipe-row-leading"
          className="absolute inset-y-0 right-full flex"
        >
          {leading.map((action, index) => (
            <ActionButton
              key={action.id ?? `${action.label}-${index}`}
              action={action}
              onRun={run}
            />
          ))}
        </div>
        <div
          ref={trailingRef}
          data-slot="swipe-row-trailing"
          className="absolute inset-y-0 left-full flex"
        >
          <div
            ref={setTray}
            data-slot="swipe-row-tray"
            className="flex items-center gap-0.5 px-2 empty:hidden"
          />
          {trailing.map((action, index) => (
            <ActionButton
              key={action.id ?? `${action.label}-${index}`}
              action={action}
              onRun={run}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Puts a row's own buttons in the trailing side of the `SwipeRow` around it, to be swiped to, or
 * leaves them where they are when no SwipeRow holds the row.
 */
export function SwipeTray({ children }: { children: React.ReactNode }) {
  const tray = React.useContext(SwipeTrayContext);
  if (tray === undefined) return <>{children}</>;
  if (tray === null) return null;
  return createPortal(<RowControls>{children}</RowControls>, tray);
}

/** Whether a `SwipeRow` holds what is drawn here, so its row's own buttons go to its tray. */
export function useInSwipeRow(): boolean {
  return React.useContext(SwipeTrayContext) !== undefined;
}
