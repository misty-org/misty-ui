import { useEffect, useRef, type RefObject } from "react";
import { arena, type ArenaMember, type PointerPoint } from "./arena";
import { prepareHaptic, type HapticKind } from "./haptics";
import { axisAccepts, gestureSlop, lockAxis, touchActionFor, type GestureAxis } from "./axis";
import { VelocityTracker } from "./velocity";
import { useTouchPlatform } from "../lib/touch_platform";
import { readDeviceFrame } from "../touch/device_frame";

/** Where a pan is: its movement since it took the touch, the finger now, and its speed (px a second). */
export type PanInfo = {
  dx: number;
  dy: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  pointerType: string;
  event: PointerEvent;
};

export type PanEndInfo = PanInfo & { cancelled: boolean };

export type PanOptions = {
  /** The axis it takes; the other is left to the browser's own scroll. Defaults to `both`. */
  axis?: GestureAxis;
  /** How far the finger moves before it takes the touch. */
  slop?: number;
  /** Its name, for other recognizers' `requireFail`. */
  name?: string;
  /** Recognizers (by name) that must give up before this one may take the touch. */
  requireFail?: readonly string[];
  /** Only a press starting this close to one edge of the element joins (an edge swipe). */
  edge?: { side: "left" | "right"; size: number };
  /** Asked once the movement has settled on an axis; false leaves the touch to others. */
  canStart?: (info: PanInfo) => boolean;
  /** Stops the page scrolling while this pan holds the touch (a sheet dragged inside a scroller). */
  preventScroll?: boolean;
  /** Sets the element's `touch-action` for its axis. On by default. */
  touchAction?: boolean;
  /** The haptic it may play at a threshold, readied as the finger lands so it plays on time. */
  prepare?: HapticKind;
  enabled?: boolean;
  onStart?: (info: PanInfo) => void;
  onMove?: (info: PanInfo) => void;
  onEnd?: (info: PanEndInfo) => void;
};

/**
 * What a recognizer listens on: a ref, or the element itself where it mounts after the hook first
 * runs (inside a portal), so the recognizer attaches once it is there.
 */
export type GestureTarget = RefObject<HTMLElement | null> | HTMLElement | null;

function elementOf(target: GestureTarget): HTMLElement | null {
  if (!target) return null;
  return "current" in target ? target.current : target;
}

function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

function blockScroll(event: TouchEvent) {
  if (arena.preventsScroll() && event.cancelable) event.preventDefault();
}

function attach(element: HTMLElement, member: () => ArenaMember | null, touchAction?: string) {
  arena.install();
  const down = (event: PointerEvent) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const joined = member();
    if (joined) arena.join(joined, event);
  };
  const previous = element.style.touchAction;
  if (touchAction) element.style.touchAction = touchAction;
  element.addEventListener("pointerdown", down);
  element.addEventListener("touchmove", blockScroll, { passive: false });
  return () => {
    element.removeEventListener("pointerdown", down);
    element.removeEventListener("touchmove", blockScroll);
    if (touchAction) element.style.touchAction = previous;
  };
}

/**
 * A drag on one element, the base of every other recognizer: it joins each press on the element,
 * waits until the finger has moved past the slop, locks to an axis and takes the touch only when
 * that axis is its own (`axis`), so a list still scrolls natively under a sideways pan. It reports
 * movement from the moment it took the touch, so what it moves never jumps, and its speed on
 * release. It takes a ref, or the element itself where that mounts later than the hook (inside a
 * portal), attaching once the element is there. For a feature, use the touch pieces built on it (`SwipeRow`, `BottomSheet`,
 * `StackNavigator`); never a pointer handler of its own.
 */
export function usePan(ref: GestureTarget, options: PanOptions): void {
  const latest = useLatest(options);
  const enabled = options.enabled ?? true;
  const axis = options.axis ?? "both";
  const wantsTouchAction = options.touchAction ?? true;
  useEffect(() => {
    const element = elementOf(ref);
    if (!element || !enabled) return;
    const tracker = new VelocityTracker();
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;
    let started = false;
    const info = (event: PointerEvent): PanInfo => {
      const velocity = tracker.velocity(event.timeStamp);
      return {
        dx: event.clientX - originX,
        dy: event.clientY - originY,
        x: event.clientX,
        y: event.clientY,
        startX,
        startY,
        vx: velocity.x,
        vy: velocity.y,
        pointerType: event.pointerType,
        event,
      };
    };
    const member: ArenaMember = {
      state: "failed",
      requireFail: [],
      preventScroll: false,
      move(event) {
        if (event.pointerId !== pointerId) return;
        tracker.add(event.timeStamp, event.clientX, event.clientY);
        if (member.state === "active") {
          latest.current.onMove?.(info(event));
          return;
        }
        if (member.state === "waiting") return;
        const locked = lockAxis(
          event.clientX - startX,
          event.clientY - startY,
          latest.current.slop ?? gestureSlop,
        );
        if (!locked) return;
        const settled = info(event);
        const canStart = latest.current.canStart;
        if (!axisAccepts(axis, locked) || (canStart && !canStart(settled))) {
          arena.fail(member);
          return;
        }
        arena.request(member, event);
      },
      win(event) {
        started = true;
        originX = event.clientX;
        originY = event.clientY;
        latest.current.onStart?.(info(event));
      },
      lose() {
        started = false;
      },
      end(event, cancelled) {
        if (!started) return;
        started = false;
        tracker.add(event.timeStamp, event.clientX, event.clientY);
        latest.current.onEnd?.({ ...info(event), cancelled });
      },
    };
    const join = () => {
      const current = latest.current;
      member.name = current.name;
      member.requireFail = current.requireFail ?? [];
      member.preventScroll = current.preventScroll ?? false;
      return member;
    };
    const detach = attach(element, () => null, wantsTouchAction ? touchActionFor(axis) : undefined);
    const down = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      if (!event.isPrimary) return;
      const edge = latest.current.edge;
      if (edge) {
        const box = element.getBoundingClientRect();
        const from = edge.side === "left" ? event.clientX - box.left : box.right - event.clientX;
        if (from > edge.size) return;
      }
      pointerId = event.pointerId;
      startX = originX = event.clientX;
      startY = originY = event.clientY;
      started = false;
      tracker.reset();
      tracker.add(event.timeStamp, event.clientX, event.clientY);
      const ready = latest.current.prepare;
      if (ready) prepareHaptic(ready);
      arena.join(join(), event);
    };
    element.addEventListener("pointerdown", down);
    return () => {
      element.removeEventListener("pointerdown", down);
      detach();
      if (member.state === "active" || member.state === "waiting") arena.fail(member);
    };
  }, [ref, enabled, axis, wantsTouchAction, latest]);
}

export type EdgePanOptions = Omit<PanOptions, "axis" | "edge"> & {
  side?: "left" | "right";
  /** How far from the edge a press may start, in px. */
  size?: number;
};

/**
 * A sideways drag that starts at one edge of the element, as iOS's swipe back: it joins only a
 * press within `size` of that edge and goes by the name `edge-back` unless given another, so a
 * row's own swipe can wait for it (`requireFail: ["edge-back"]`).
 */
export function useEdgePan(ref: GestureTarget, options: EdgePanOptions): void {
  const side = options.side ?? "left";
  usePan(ref, {
    ...options,
    name: options.name ?? "edge-back",
    axis: "x",
    edge: { side, size: options.size ?? 24 },
    canStart: (info) =>
      (side === "left" ? info.event.clientX >= info.startX : info.event.clientX <= info.startX) &&
      (options.canStart?.(info) ?? true),
  });
}

export type SwipeDirection = "left" | "right" | "up" | "down";

export type SwipeOptions = Omit<PanOptions, "onEnd"> & {
  /** Fewer px a second than this, and a short move, is no swipe. */
  minVelocity?: number;
  minDistance?: number;
  onSwipe: (direction: SwipeDirection, info: PanEndInfo) => void;
};

/** A flick in one direction: a pan whose release was fast enough, or long enough, to count. */
export function useSwipe(ref: GestureTarget, options: SwipeOptions): void {
  const minVelocity = options.minVelocity ?? 300;
  const minDistance = options.minDistance ?? 48;
  usePan(ref, {
    ...options,
    onEnd: (info) => {
      if (info.cancelled) return;
      const horizontal = Math.abs(info.dx) >= Math.abs(info.dy);
      const distance = horizontal ? info.dx : info.dy;
      const speed = horizontal ? info.vx : info.vy;
      if (Math.abs(speed) < minVelocity && Math.abs(distance) < minDistance) return;
      const sign = Math.abs(speed) >= minVelocity ? Math.sign(speed) : Math.sign(distance);
      const direction: SwipeDirection = horizontal
        ? sign > 0
          ? "right"
          : "left"
        : sign > 0
          ? "down"
          : "up";
      options.onSwipe(direction, info);
    },
  });
}

export type LongPressOptions = {
  /**
   * How long the finger rests before it counts, in ms. Left out, it follows the platform: 400ms on
   * iOS, and on Android the system's own long press (its `contextmenu`, which follows the person's
   * Touch & hold delay), with the delay the phone shell reports as a fallback.
   */
  delay?: number;
  slop?: number;
  name?: string;
  requireFail?: readonly string[];
  enabled?: boolean;
  /** Only these pointers count; by default touch and pen, as a mouse has its right button. */
  pointerTypes?: readonly string[];
  /** The haptic it plays as it takes the touch, readied as the finger lands so it plays on time. */
  prepare?: HapticKind;
  /**
   * On iOS, told `true` once the finger has rested 150ms, for the press-down cue before the lift,
   * and `false` once that press ends or turns into the long press.
   */
  onCue?: (pressed: boolean) => void;
  onLongPress: (point: PointerPoint, event: PointerEvent) => void;
};

const iosLongPress = 400;
const iosCue = 150;

/**
 * A finger held still on the element: once it has rested long enough without moving past the slop,
 * it takes the touch (so the click that would follow is swallowed) and calls `onLongPress` with
 * where the finger is. On iOS that is 400ms, with `onCue` at 150ms; on Android it is the system's
 * own long press, so it follows the person's Touch & hold delay. While the press may still become a
 * long press, the system's callout and text selection stay off the element.
 */
export function useLongPress(ref: GestureTarget, options: LongPressOptions): void {
  const latest = useLatest(options);
  const enabled = options.enabled ?? true;
  const platform = useTouchPlatform();
  useEffect(() => {
    const element = elementOf(ref);
    if (!element || !enabled) return;
    const android = platform === "android";
    let timer: number | undefined;
    let cueTimer: number | undefined;
    let cued = false;
    let pressing = false;
    let pointerId = -1;
    let point: PointerPoint = { x: 0, y: 0 };
    let last: PointerEvent | null = null;
    let previousSelect: string | null = null;
    const uncue = () => {
      if (cueTimer !== undefined) window.clearTimeout(cueTimer);
      cueTimer = undefined;
      if (!cued) return;
      cued = false;
      latest.current.onCue?.(false);
    };
    const clear = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
      uncue();
    };
    const release = () => {
      clear();
      pressing = false;
      if (previousSelect !== null) {
        element.style.setProperty("user-select", previousSelect);
        element.style.setProperty("-webkit-user-select", previousSelect);
        previousSelect = null;
      }
    };
    const take = () => {
      if (member.state === "possible" && last) arena.request(member, last);
    };
    const member: ArenaMember = {
      state: "failed",
      requireFail: [],
      preventScroll: true,
      move(event) {
        if (event.pointerId !== pointerId || member.state === "active") return;
        last = event;
        const moved = Math.hypot(event.clientX - point.x, event.clientY - point.y);
        if (moved > (latest.current.slop ?? gestureSlop + 2)) {
          release();
          arena.fail(member);
        }
      },
      win(event) {
        clear();
        latest.current.onLongPress({ x: event.clientX, y: event.clientY }, event);
      },
      lose: release,
      end: release,
    };
    arena.install();
    const down = (event: PointerEvent) => {
      const types = latest.current.pointerTypes ?? ["touch", "pen"];
      if (!event.isPrimary || !types.includes(event.pointerType)) return;
      pointerId = event.pointerId;
      point = { x: event.clientX, y: event.clientY };
      last = event;
      member.name = latest.current.name;
      member.requireFail = latest.current.requireFail ?? [];
      const ready = latest.current.prepare;
      if (ready) prepareHaptic(ready);
      arena.join(member, event);
      release();
      pressing = true;
      previousSelect = element.style.getPropertyValue("user-select");
      element.style.setProperty("user-select", "none");
      element.style.setProperty("-webkit-user-select", "none");
      const delay =
        latest.current.delay ??
        (android ? readDeviceFrame().longPressMs || iosLongPress : iosLongPress);
      timer = window.setTimeout(() => {
        timer = undefined;
        take();
      }, delay);
      if (!android && latest.current.onCue) {
        cueTimer = window.setTimeout(() => {
          cueTimer = undefined;
          if (member.state !== "possible") return;
          cued = true;
          latest.current.onCue?.(true);
        }, iosCue);
      }
    };
    const menu = (event: MouseEvent) => {
      if (!pressing || (member.state !== "possible" && member.state !== "active")) return;
      event.preventDefault();
      if (android && latest.current.delay === undefined) {
        if (timer !== undefined) window.clearTimeout(timer);
        timer = undefined;
        take();
      }
    };
    const select = (event: Event) => {
      if (pressing && (member.state === "possible" || member.state === "active")) {
        event.preventDefault();
      }
    };
    const previousCallout = element.style.getPropertyValue("-webkit-touch-callout");
    element.style.setProperty("-webkit-touch-callout", "none");
    element.addEventListener("pointerdown", down);
    element.addEventListener("touchmove", blockScroll, { passive: false });
    element.addEventListener("contextmenu", menu);
    element.addEventListener("selectstart", select);
    return () => {
      release();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("touchmove", blockScroll);
      element.removeEventListener("contextmenu", menu);
      element.removeEventListener("selectstart", select);
      element.style.setProperty("-webkit-touch-callout", previousCallout);
    };
  }, [ref, enabled, platform, latest]);
}

export type PinchInfo = {
  scale: number;
  originX: number;
  originY: number;
  event: PointerEvent;
};

export type PinchOptions = {
  name?: string;
  enabled?: boolean;
  onStart?: (info: PinchInfo) => void;
  onChange?: (info: PinchInfo) => void;
  onEnd?: (info: PinchInfo) => void;
};

/**
 * Two fingers on the element pulled apart or together: it takes the touch as the second finger
 * lands and reports the scale since then and the point between the fingers.
 */
export function usePinch(ref: GestureTarget, options: PinchOptions): void {
  const latest = useLatest(options);
  const enabled = options.enabled ?? true;
  useEffect(() => {
    const element = elementOf(ref);
    if (!element || !enabled) return;
    let startDistance = 0;
    let current: PinchInfo | null = null;
    const measure = (pointers: ReadonlyMap<number, PointerPoint>, event: PointerEvent) => {
      const [a, b] = [...pointers.values()];
      if (!a || !b) return null;
      return {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        info: {
          scale: 1,
          originX: (a.x + b.x) / 2,
          originY: (a.y + b.y) / 2,
          event,
        },
      };
    };
    const member: ArenaMember = {
      state: "failed",
      requireFail: [],
      preventScroll: true,
      move(event) {
        if (member.state !== "active") return;
        const measured = measure(arena.pointers, event);
        if (!measured || startDistance === 0) return;
        current = {
          ...measured.info,
          scale: measured.distance / startDistance,
        };
        latest.current.onChange?.(current);
      },
      pointerDown(event, pointers) {
        if (pointers.size !== 2 || !element.contains(event.target as Node)) return;
        const measured = measure(pointers, event);
        if (!measured || measured.distance === 0) return;
        startDistance = measured.distance;
        arena.request(member, event);
      },
      pointerUp() {
        if (member.state !== "active") return;
        if (current) latest.current.onEnd?.(current);
        current = null;
        arena.fail(member);
      },
      win(event) {
        current = { ...measure(arena.pointers, event)!.info };
        latest.current.onStart?.(current);
      },
      lose() {
        current = null;
      },
      end() {
        if (current) latest.current.onEnd?.(current);
        current = null;
      },
    };
    const detach = attach(
      element,
      () => {
        member.name = latest.current.name;
        return member;
      },
      "pan-x pan-y",
    );
    return detach;
  }, [ref, enabled, latest]);
}
