// Orca emulator-pane/input/{emulator-screen-gesture,use-emulator-wheel-gesture}.ts.
// MIT © 2026 Lovecast Inc. See NOTICE. Android input takes one complete swipe,
// so coalesce a burst of trackpad samples before releasing it.
type Point = { x: number; y: number };
export function bindEmulatorWheel(
  element: HTMLElement,
  activity: (started: boolean) => void,
  release: (start: Point, end: Point) => void,
  pointerActive: () => boolean,
) {
  let start: Point | undefined;
  let delta = { x: 0, y: 0 };
  let timer: number | undefined;
  const cancel = () => {
    window.clearTimeout(timer);
    if (start) activity(false);
    start = undefined;
    delta = { x: 0, y: 0 };
  };
  function finish() {
    if (
      !start ||
      document.hidden ||
      pointerActive() ||
      Math.hypot(delta.x, delta.y) < 1e-9
    )
      return cancel();
    const origin = start;
    for (const axis of ["x", "y"] as const) {
      if (origin[axis] <= 0.12 && delta[axis] < 0) origin[axis] = 0.88;
      else if (origin[axis] >= 0.88 && delta[axis] > 0) origin[axis] = 0.12;
    }
    const fraction = (position: number, amount: number) =>
      amount === 0
        ? Infinity
        : ((amount < 0 ? 0.12 : 0.88) - position) / amount;
    const travel = Math.min(
      1,
      fraction(origin.x, delta.x),
      fraction(origin.y, delta.y),
    );
    const end = {
      x: origin.x + travel * delta.x,
      y: origin.y + travel * delta.y,
    };
    cancel();
    release(origin, end);
  }
  const wheel = (event: WheelEvent) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.defaultPrevented ||
      document.hidden ||
      pointerActive()
    )
      return;
    const { width, height, left, top } = element.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    const scale = (value: number, extent: number) =>
      (-value *
        1.2 *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? extent : 1)) /
      extent;
    const x = scale(event.deltaX, width);
    const y = scale(event.deltaY, height);
    if ((!x && !y) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    event.preventDefault();
    if (!start) {
      const clamp = (n: number) => Math.min(0.88, Math.max(0.12, n));
      start = {
        x: clamp((event.clientX - left) / width),
        y: clamp((event.clientY - top) / height),
      };
      activity(true);
    }
    delta.x = Math.max(-1, Math.min(1, delta.x + x));
    delta.y = Math.max(-1, Math.min(1, delta.y + y));
    window.clearTimeout(timer);
    timer = window.setTimeout(finish, 80);
  };
  element.addEventListener("wheel", wheel, { passive: false });
  element.addEventListener("pointerdown", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", cancel);
  return () => {
    cancel();
    element.removeEventListener("wheel", wheel);
    element.removeEventListener("pointerdown", cancel);
    window.removeEventListener("blur", cancel);
    document.removeEventListener("visibilitychange", cancel);
  };
}
