// Adapted from T3 Code apps/web/src/components/device/{DeviceStreamView.tsx,
// deviceFrameLayout.ts} at 3230a8a3. MIT © 2026 T3 Tools Inc.
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Text } from "../../display/Text";
import { cn } from "../../class_names";
import { bindEmulatorWheel } from "./emulator_wheel";

import {
  fitDeviceFrameToPane,
  resolveDeviceFrameKind,
} from "./emulator-device-frame-layout";

interface Size {
  width: number;
  height: number;
}
type Point = { x: number; y: number };

function fitDeviceFrame(aspect: number, width: number, height: number) {
  if (width <= 0 || height <= 0) return undefined;
  const byHeight = { width: height * aspect, height };
  return byHeight.width <= width ? byHeight : { width, height: width / aspect };
}

function normalizedPoint(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
}

function coordinates(point: Point, screen: Size) {
  return [
    Math.round(point.x * (screen.width - 1)),
    Math.round(point.y * (screen.height - 1)),
  ];
}

/** T3's fitted frame with a single pointer owner. A still image has no touch stream.
 * Only a completed tap or drag can submit an action, never an interrupted gesture. */
export function DeviceSnapshot(props: {
  source?: string;
  video?: HTMLCanvasElement;
  wheel?: boolean;
  name: string;
  framed?: boolean;
  onFrameError?: () => void;
  revision?: number;
  onOrientation?: (landscape: boolean) => void;
  onGestureActivity?: (active: boolean) => void;
  onGesture?: (kind: "tap" | "swipe", coordinates: string) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const pointer = useRef<
    | { id: number; point: Point; x: number; y: number; start: number }
    | undefined
  >(undefined);
  const [imageSize, setScreen] = useState<Size>();
  const screen = props.video || imageSize;
  const videoHost = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });
  useLayoutEffect(() => {
    if (!props.video || !videoHost.current) return;
    const element = videoHost.current;
    element.replaceChildren(props.video);
    props.onOrientation?.(props.video.width > props.video.height);
    return () => element.replaceChildren();
  }, [props.video]);
  useLayoutEffect(() => {
    const element = props.video ? videoHost.current : still.current;
    if (!element || !screen || !props.wheel || !props.onGesture) return;
    return bindEmulatorWheel(
      element,
      (active) => latest.current.onGestureActivity?.(active),
      (start, end) => {
        const a = coordinates(start, screen);
        const b = coordinates(end, screen);
        if (a[0] === b[0] && a[1] === b[1]) return;
        latest.current.onGesture?.("swipe", [...a, ...b, 150].join(","));
      },
      () => !!pointer.current,
    );
  }, [props.wheel, !!props.onGesture, props.video, props.source, screen]);
  const [space, setSpace] = useState<Size>();
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () =>
      setSpace({ width: el.clientWidth, height: el.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    setFailed(false);
  }, [props.source, props.revision, props.video]);
  useLayoutEffect(() => {
    const cancel = () => {
      if (pointer.current) latest.current.onGestureActivity?.(false);
      pointer.current = undefined;
    };
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      cancel();
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [props.source, !!props.onGesture, props.video, props.wheel]);
  const fit =
    screen &&
    space &&
    fitDeviceFrame(screen.width / screen.height, space.width, space.height);
  const aspect = screen && screen.width / screen.height;
  const chrome =
    props.framed && aspect && space
      ? fitDeviceFrameToPane(
          space,
          aspect,
          resolveDeviceFrameKind(props.name, aspect),
        )
      : undefined;
  const onDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || pointer.current || !props.onGesture || !screen)
      return;
    const point = normalizedPoint(event);
    if (!point) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    props.onGestureActivity?.(true);
    pointer.current = {
      id: event.pointerId,
      point,
      x: event.clientX,
      y: event.clientY,
      start: event.timeStamp,
    };
  };
  const end = (event: PointerEvent<HTMLElement>) => {
    const from = pointer.current;
    if (!from || from.id !== event.pointerId) return;
    pointer.current = undefined;
    props.onGestureActivity?.(false);
    const point = normalizedPoint(event);
    if (!point || !screen || event.type !== "pointerup" || !props.onGesture)
      return;
    const start = coordinates(from.point, screen);
    const still =
      Math.hypot(event.clientX - from.x, event.clientY - from.y) < 5;
    const duration = Math.min(
      5000,
      Math.max(50, Math.round(event.timeStamp - from.start)),
    );
    // Still previews have always allowed holding the frame to aim a tap.
    // Only the live virtual screen translates a hold into a long press.
    if (still && (!props.video || !props.wheel || duration < 500))
      props.onGesture("tap", start.join(","));
    else {
      props.onGesture(
        "swipe",
        [
          ...start,
          ...(still ? start : coordinates(point, screen)),
          duration,
        ].join(","),
      );
    }
  };
  const surface = {
    className: cn(
      "max-h-full max-w-full select-none",
      props.onGesture && "cursor-crosshair touch-none",
    ),
    style: chrome
      ? { width: "100%", height: "100%", borderRadius: chrome.innerRadius }
      : fit || undefined,
    onPointerDown: onDown,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
  return (
    <div
      ref={frame}
      className={cn(
        "flex min-h-32 min-w-0 items-center justify-center",
        props.framed ? "h-full" : "h-[min(53vh,34rem)]",
      )}
    >
      {failed ? (
        <Text role="alert" tone="danger" wrap>
          Couldn’t display this image. Capture a new snapshot.
        </Text>
      ) : (
        <div
          className={
            chrome ? "flex max-h-full max-w-full bg-row-hover" : "contents"
          }
          style={
            chrome
              ? {
                  width: chrome.shellWidth,
                  height: chrome.shellHeight,
                  padding: chrome.bezel,
                  borderRadius: chrome.outerRadius,
                }
              : undefined
          }
        >
          {props.video ? (
            <div
              {...surface}
              className={cn(surface.className, "overflow-hidden")}
              role="img"
              aria-label={`Preview of ${props.name}`}
              ref={videoHost}
            />
          ) : (
            <img
              {...surface}
              ref={still}
              alt={`Snapshot of ${props.name}`}
              src={props.source}
              draggable={false}
              onLoad={(event) => {
                const { naturalWidth: width, naturalHeight: height } =
                  event.currentTarget;
                setScreen({ width, height });
                props.onOrientation?.(width > height);
              }}
              onError={() => {
                setFailed(true);
                props.onFrameError?.();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
