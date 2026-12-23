import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { scrollHolder } from "./collection_virtual";

/** How a box meets what was picked before it: Shift adds to it, ⌘ (Ctrl) switches each item. */
type BoxMode = "replace" | "add" | "switch";

type Point = { x: number; y: number };

type BoxItem = { id: string; selectable?: boolean };

/** The rows and tiles a box covers in one list or grid, both ends included. */
type BoxSpan = {
  mode: BoxMode;
  perRow: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
};

/** The drawn box, in pixels from the collection's top left. */
type BoxRect = { left: number; top: number; width: number; height: number };

/** One list or grid of the collection: its items in the order drawn, and where its rows lie. */
type BoxPlace = {
  items: ReadonlyArray<BoxItem>;
  at(): { element: HTMLElement; perRow: number; stride: number } | null;
};

/** How far the pointer moves before a press on empty space becomes a box. */
const liftAt = 4;
/** This close to the top or bottom edge, the box scrolls what is under it. */
const edge = 28;

const items = "[data-collection-row], [data-collection-item]";
const controls =
  "button, a, input, textarea, select, th, [contenteditable=true], [role=separator], [data-slot=row-actions]";

function sameFields<T extends object>(a: T | null, b: T) {
  return a !== null && (Object.keys(b) as (keyof T)[]).every((key) => a[key] === b[key]);
}

/** The first and last of `count` strips, `step` apart with `gap` between, that `from`–`to` meets. */
function reach(from: number, to: number, step: number, gap: number, count: number) {
  return [
    Math.max(0, Math.floor((from + gap) / step)),
    Math.min(count - 1, Math.ceil(to / step) - 1),
  ] as const;
}

/**
 * What a box covers in one list or grid, worked out from where its rows lie, so rows that aren't
 * drawn count too and the work doesn't grow with the number of items.
 */
function spanOf(place: BoxPlace, from: Point, to: Point, mode: BoxMode): BoxSpan {
  const none: BoxSpan = { mode, perRow: 1, top: 0, bottom: -1, left: 0, right: -1 };
  const at = place.at();
  if (!at || !place.items.length || !(at.stride > 0)) return none;
  const { element, perRow, stride } = at;
  const area = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const rows = Math.ceil(place.items.length / perRow);
  const [top, bottom] = reach(
    from.y - area.top,
    to.y - area.top,
    stride,
    parseFloat(style.rowGap) || 0,
    rows,
  );
  const gap = parseFloat(style.columnGap) || 0;
  const [left, right] =
    perRow === 1
      ? [0, 0]
      : reach(
          from.x - area.left,
          to.x - area.left,
          (area.width + gap) / perRow,
          gap,
          perRow,
        );
  if (top > bottom || left > right) return none;
  return { mode, perRow, top, bottom, left, right };
}

const covers = (span: BoxSpan, index: number) => {
  const row = Math.floor(index / span.perRow);
  const column = index % span.perRow;
  return (
    row >= span.top && row <= span.bottom && column >= span.left && column <= span.right
  );
};

function coveredIds(place: BoxPlace, span: BoxSpan) {
  const ids: string[] = [];
  for (let row = span.top; row <= span.bottom; row += 1)
    for (let column = span.left; column <= span.right; column += 1) {
      const item = place.items[row * span.perRow + column];
      if (item?.selectable) ids.push(item.id);
    }
  return ids;
}

/**
 * The box being drawn, held outside React's state so that moving it redraws only the box, and a
 * list or grid only when what it covers there changes.
 */
function createBox() {
  const listeners = new Set<() => void>();
  const spans = new Map<BoxPlace, BoxSpan | null>();
  let rect: BoxRect | null = null;
  const tell = () => {
    for (const listener of listeners) listener();
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    rect: () => rect,
    span: (place: BoxPlace) => spans.get(place) ?? null,
    add(place: BoxPlace) {
      spans.set(place, null);
      return () => {
        spans.delete(place);
      };
    },
    /** Draws the box between two points of the collection. */
    draw(root: HTMLElement, a: Point, b: Point, mode: BoxMode) {
      const origin = root.getBoundingClientRect();
      const next = {
        left: Math.min(a.x, b.x),
        top: Math.min(a.y, b.y),
        width: Math.abs(a.x - b.x),
        height: Math.abs(a.y - b.y),
      };
      let changed = !sameFields(rect, next);
      if (changed) rect = next;
      const from = { x: origin.left + next.left, y: origin.top + next.top };
      const to = { x: from.x + next.width, y: from.y + next.height };
      for (const [place, was] of spans) {
        const span = spanOf(place, from, to, mode);
        if (sameFields(was, span)) continue;
        spans.set(place, span);
        changed = true;
      }
      if (changed) tell();
    },
    /**
     * The selection the box makes of `before`, the item nearest the pointer last, so a caller
     * that keeps its latest item in view doesn't scroll away from it. Null when it changes nothing.
     */
    picks(before: ReadonlyArray<string>, mode: BoxMode, upward: boolean) {
      const drawn = [...spans].sort(
        ([a], [b]) => topOf(a) - topOf(b),
      );
      const covered = drawn.flatMap(([place, span]) => (span ? coveredIds(place, span) : []));
      if (upward) covered.reverse();
      if (mode === "replace") return covered;
      if (!covered.length) return null;
      const under = new Set(covered);
      const had = new Set(before);
      const kept = before.filter((id) => !under.has(id));
      if (mode === "add") return [...kept, ...covered];
      const fresh = covered.filter((id) => !had.has(id));
      if (fresh.length || !kept.length) return [...kept, ...fresh];
      const order = new Map(
        drawn.flatMap(([place]) => place.items).map((item, index) => [item.id, index]),
      );
      const here = order.get(covered[covered.length - 1]) ?? 0;
      const away = (id: string) => Math.abs((order.get(id) ?? Infinity) - here);
      const last = kept.reduce((best, id) => (away(id) < away(best) ? id : best));
      return [...kept.filter((id) => id !== last), last];
    },
    clear() {
      rect = null;
      for (const place of spans.keys()) spans.set(place, null);
      tell();
    },
  };
}

const topOf = (place: BoxPlace) => place.at()?.element.getBoundingClientRect().top ?? 0;

export type CollectionBox = ReturnType<typeof createBox>;

/** Whether a press is on the element's own scrollbar. */
function onScrollbar(target: HTMLElement, event: PointerEvent) {
  const area = target.getBoundingClientRect();
  return (
    (target.offsetWidth > target.clientWidth &&
      event.clientX >= area.left + target.clientLeft + target.clientWidth) ||
    (target.offsetHeight > target.clientHeight &&
      event.clientY >= area.top + target.clientTop + target.clientHeight)
  );
}

/** The click that ends a box is not a click on what lies under it. */
function skipClick() {
  const release = () => {
    window.removeEventListener("click", skip, true);
    window.removeEventListener("pointerdown", release, true);
  };
  const skip = (click: MouseEvent) => {
    if (click.detail === 0) return;
    click.preventDefault();
    click.stopImmediatePropagation();
    release();
  };
  window.addEventListener("click", skip, true);
  window.addEventListener("pointerdown", release, true);
}

function startBox(
  event: PointerEvent,
  root: HTMLElement,
  holder: HTMLElement,
  box: CollectionBox,
  finish: (result: { mode: BoxMode; upward: boolean } | "press") => void,
) {
  const mode: BoxMode = event.shiftKey
    ? "add"
    : event.metaKey || event.ctrlKey
      ? "switch"
      : "replace";
  const { pointerId } = event;
  const pressed = { x: event.clientX, y: event.clientY };
  const origin = root.getBoundingClientRect();
  const from = { x: pressed.x - origin.left, y: pressed.y - origin.top };
  let point = pressed;
  let to = from;
  let active = false;
  let ended = false;
  let frame = 0;

  const draw = () => {
    const view = holder.getBoundingClientRect();
    const speed =
      point.y < view.top + edge
        ? -Math.ceil((view.top + edge - point.y) / 4)
        : point.y > view.bottom - edge
          ? Math.ceil((point.y - view.bottom + edge) / 4)
          : 0;
    if (speed) holder.scrollTop += speed;
    const now = root.getBoundingClientRect();
    const right = view.right - (holder.offsetWidth - holder.clientWidth);
    const bottom = view.bottom - (holder.offsetHeight - holder.clientHeight);
    to = {
      x: Math.min(right, Math.max(view.left, point.x)) - now.left,
      y: Math.min(bottom, Math.max(view.top, point.y)) - now.top,
    };
    box.draw(root, from, to, mode);
  };
  const tick = () => {
    if (ended) return;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const stop = (commit: boolean) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", cancel, true);
    window.removeEventListener("contextmenu", cancel, true);
    window.removeEventListener("blur", cancel);
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("selectstart", keepText, true);
    if (active) {
      if (commit) draw();
      skipClick();
      if (commit) finish({ mode, upward: to.y < from.y });
      box.clear();
    } else if (commit && mode === "replace") finish("press");
  };
  const cancel = () => stop(false);
  const keepText = (select: Event) => select.preventDefault();
  const key = (pressedKey: KeyboardEvent) => {
    if (pressedKey.key !== "Escape" || !active) return;
    pressedKey.preventDefault();
    pressedKey.stopImmediatePropagation();
    cancel();
  };
  const move = (moved: PointerEvent) => {
    if (moved.pointerId !== pointerId) return;
    if (moved.buttons === 0) return cancel();
    point = { x: moved.clientX, y: moved.clientY };
    if (!active && Math.hypot(point.x - pressed.x, point.y - pressed.y) >= liftAt) {
      active = true;
      // Captured, the pointer lights up nothing it passes over.
      try {
        holder.setPointerCapture?.(pointerId);
      } catch {
        // The pointer has already gone.
      }
      tick();
    }
    if (active) moved.preventDefault();
  };
  const up = (lifted: PointerEvent) => {
    if (lifted.pointerId !== pointerId) return;
    point = { x: lifted.clientX, y: lifted.clientY };
    stop(true);
  };
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", cancel, true);
  window.addEventListener("contextmenu", cancel, true);
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", key, true);
  window.addEventListener("selectstart", keepText, true);
  return cancel;
}

/**
 * Picking items by drawing a box from a collection's empty space. `root` is the element the
 * collection's lists and grids lie in; the empty space of the scroller around it counts too.
 * `onSelect` is told the whole new selection once, as the box is let go, or an empty one for a
 * plain press on empty space. Until then the selection is as it was, so Escape only has to drop
 * the box.
 */
export function useCollectionBox(
  selected: ReadonlyArray<string>,
  onSelect: ((ids: string[]) => void) | undefined,
) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [box] = useState(createBox);
  const latest = useRef({ selected, onSelect });
  latest.current = { selected, onSelect };
  const on = onSelect !== undefined;
  useEffect(() => {
    if (!on || !root) return;
    const holder = scrollHolder(root) ?? root;
    let cancel: (() => void) | undefined;
    const press = (event: PointerEvent) => {
      const target = event.target;
      if (
        event.button !== 0 ||
        !event.isPrimary ||
        event.pointerType === "touch" ||
        !(target instanceof HTMLElement) ||
        !(root.contains(target) || target.contains(root)) ||
        target.closest(controls) ||
        onScrollbar(target, event)
      )
        return;
      // A list row's step in from the edge: a box may start there, but a press is the row's.
      const gutter = target.closest("[data-gutter]") !== null;
      if (!gutter && target.closest(items)) return;
      cancel?.();
      cancel = startBox(event, root, holder, box, (result) => {
        const { selected: before, onSelect: select } = latest.current;
        if (result === "press") {
          if (!gutter && before.length) select?.([]);
          return;
        }
        const picks = box.picks(before, result.mode, result.upward);
        if (picks) select?.(picks);
      });
    };
    holder.addEventListener("pointerdown", press);
    return () => {
      holder.removeEventListener("pointerdown", press);
      cancel?.();
    };
  }, [on, root, box]);
  return { box: on ? box : undefined, boxRef: setRoot };
}

const still = () => () => undefined;

/** Whether an item of one list or grid is picked, as a box being drawn over it would leave it. */
export function useBoxPicked(
  box: CollectionBox | undefined,
  { items: shown, at }: BoxPlace,
  selectedIds: ReadonlyArray<string>,
) {
  const picked = useMemo(() => new Set(selectedIds), [selectedIds]);
  const place = useRef<BoxPlace>({ items: shown, at });
  place.current.items = shown;
  place.current.at = at;
  useLayoutEffect(() => box?.add(place.current), [box]);
  const span = useSyncExternalStore(
    box?.subscribe ?? still,
    () => box?.span(place.current) ?? null,
    () => null,
  );
  return (item: BoxItem, index: number) => {
    const held = picked.has(item.id);
    if (!span) return held;
    const covered = item.selectable === true && covers(span, index);
    if (span.mode === "replace") return covered;
    return span.mode === "add" ? held || covered : held !== covered;
  };
}
