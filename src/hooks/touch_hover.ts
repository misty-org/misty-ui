import { useEffect } from "react";

const holdMilliseconds = 450;
const slopPixels = 10;
const marker = "data-touch-hover";
const scopeSelector = '[class*="group/"], [data-message], [data-hover-scope]';

/**
 * Gives touch screens a hover: a long press on anything marks it and everything around it with
 * `data-touch-hover`, which every `hover:` and `group-hover/…:` class answers as it does a pointer
 * resting there, so a row's hidden tools and a message's bar show. The mark stays while touches
 * land inside the pressed row (so its tools can be tapped) and clears on a touch anywhere else.
 * Real `:hover` still only applies on devices that have one, so a tap never leaves a sticky hover.
 * It does not open a context menu: rows with one open it on the same long press through
 * `ContextMenu`. Call it once, in the root of a touch app.
 */
export function useTouchHover(): void {
  useEffect(() => installTouchHover(document), []);
}

function installTouchHover(target: Document): () => void {
  let timer: number | undefined;
  let startX = 0;
  let startY = 0;
  let marked: Element[] = [];
  let scope: Element | null = null;

  const clear = () => {
    for (const element of marked) element.removeAttribute(marker);
    marked = [];
    scope = null;
  };
  const cancel = () => {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
  };
  const press = (leaf: Element) => {
    clear();
    for (let node: Element | null = leaf; node; node = node.parentElement) {
      node.setAttribute(marker, "");
      marked.push(node);
    }
    scope = leaf.closest(scopeSelector);
  };

  const down = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    cancel();
    const leaf = event.target instanceof Element ? event.target : null;
    if (!leaf) return;
    if (!scope?.contains(leaf)) clear();
    startX = event.clientX;
    startY = event.clientY;
    timer = window.setTimeout(() => {
      timer = undefined;
      press(leaf);
    }, holdMilliseconds);
  };
  const move = (event: PointerEvent) => {
    if (timer === undefined || event.pointerType !== "touch") return;
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > slopPixels) cancel();
  };

  target.addEventListener("pointerdown", down, { capture: true, passive: true });
  target.addEventListener("pointermove", move, { capture: true, passive: true });
  target.addEventListener("pointerup", cancel, { capture: true, passive: true });
  target.addEventListener("pointercancel", cancel, { capture: true, passive: true });
  return () => {
    cancel();
    clear();
    target.removeEventListener("pointerdown", down, { capture: true });
    target.removeEventListener("pointermove", move, { capture: true });
    target.removeEventListener("pointerup", cancel, { capture: true });
    target.removeEventListener("pointercancel", cancel, { capture: true });
  };
}
