/** Reading speed, in pixels a second, on the way to a name's end. */
const speed = 60;
const startWait = 350;
const endWait = 900;
const fade = "1.125rem";

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Fades the side of `element` that has more text past it, while it is part of the way along. */
function fadeSides(element: HTMLElement, atStart: boolean, atEnd: boolean, rtl: boolean) {
  const from = atStart ? "black" : `transparent, black ${fade}`;
  const to = atEnd ? "black" : `black calc(100% - ${fade}), transparent`;
  element.style.maskImage = `linear-gradient(to ${rtl ? "left" : "right"}, ${from}, ${to})`;
}

/**
 * While the pointer or keyboard focus is on the row around a shortened name, the name glides once
 * to its end, waits, and glides back. Leaving the row brings it back at once. Only its own box
 * scrolls, so nothing around it moves. Stands still with reduced motion. Returns the clean-up.
 */
export function scrollLongText(element: HTMLElement): () => void {
  const row = element.closest<HTMLElement>("[data-row-item], button, a") ?? element;
  let frame = 0;
  let timer = 0;

  const rest = () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    element.scrollLeft = 0;
    element.style.removeProperty("mask-image");
  };

  const glide = (to: "start" | "end", pace: number, then: () => void) => {
    const rtl = getComputedStyle(element).direction === "rtl";
    const from = Math.abs(element.scrollLeft);
    const began = performance.now();
    const step = (now: number) => {
      // Read each time: the row's buttons can come in and leave the name less room.
      const room = element.scrollWidth - element.clientWidth;
      const goal = to === "end" ? room : 0;
      const length = Math.max(250, (Math.abs(goal - from) / pace) * 1000);
      const part = Math.min(1, Math.max(0, now - began) / length);
      const at = from + (goal - from) * easeInOut(part);
      element.scrollLeft = rtl ? -at : at;
      fadeSides(element, at < 1, at > room - 1, rtl);
      if (part < 1) frame = requestAnimationFrame(step);
      else then();
    };
    frame = requestAnimationFrame(step);
  };

  const start = () => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    rest();
    timer = window.setTimeout(
      () =>
        glide("end", speed, () => {
          timer = window.setTimeout(() => glide("start", speed * 3, rest), endWait);
        }),
      startWait,
    );
  };
  const leave = () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (element.scrollLeft) glide("start", speed * 8, rest);
    else rest();
  };
  const enter = (event: PointerEvent) => {
    if (event.pointerType !== "touch") start();
  };
  const focus = (event: FocusEvent) => {
    if ((event.target as Element).matches(":focus-visible")) start();
  };

  row.addEventListener("pointerenter", enter);
  row.addEventListener("pointerleave", leave);
  row.addEventListener("focusin", focus);
  row.addEventListener("focusout", leave);
  // The row's buttons show under the pointer, which can be what leaves the name too little room.
  if (row.matches(":hover")) start();
  return () => {
    row.removeEventListener("pointerenter", enter);
    row.removeEventListener("pointerleave", leave);
    row.removeEventListener("focusin", focus);
    row.removeEventListener("focusout", leave);
    rest();
  };
}
