import { Component, type ReactNode, type RefObject } from "react";
import { prefersReducedMotion } from "../gestures/motion";
import { slideTiming } from "../hooks/pointer_reorder_motion";

/** The mark of what moves in a row: a tab, a group's chip, or the control after the last tab. */
export const afterTabs = "tab-strip:after";

interface Place {
  left: number;
  width: number;
}

interface Ghost extends Place {
  element: HTMLElement;
  /** What stood after it and before it, nearest first. */
  next: string[];
  previous: string[];
}

interface Before {
  places: Map<string, Place>;
  ghosts: Ghost[];
  scroller: number;
}

const items = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[data-tab-motion]")].map(
    (element) => [element.dataset.tabMotion!, element] as const,
  );

/** A closed tab's likeness, which only the eye finds. */
function likeness(element: HTMLElement): HTMLElement {
  const ghost = element.cloneNode(true) as HTMLElement;
  for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")])
    for (const name of [
      "id",
      "role",
      "data-tab-motion",
      "data-tab-id",
      "data-reorder-item",
      "data-reorder-handle",
      "data-reorder-preview",
    ])
      node.removeAttribute(name);
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  return ghost;
}

interface TabMotionProps {
  root: RefObject<HTMLElement | null>;
  /** The tabs and chips that show, in order. */
  ids: ReadonlyArray<string>;
  /** Everything stands where it belongs. */
  onSettled(): void;
  children: ReactNode;
}

/**
 * Slides a `TabStrip`'s tabs as they open and close. The row takes its new layout at once; what is
 * painted then moves there from where it was: a new tab is uncovered from its near edge, a closed
 * one's likeness is covered the same way, and the tabs beside them and the control after them slide
 * along. Only transform, clip and opacity move, by the Web Animations API, so they carry on while a
 * page that takes the strip into its own bar moves it. It is a class because only
 * `getSnapshotBeforeUpdate` sees a tab before it is taken out.
 */
export class TabMotion extends Component<TabMotionProps, object, Before | null> {
  private running: Animation[] = [];
  private waiting = false;
  private frame = 0;
  private release: (() => void) | undefined;

  getSnapshotBeforeUpdate(prev: TabMotionProps): Before | null {
    const now = new Set(this.props.ids);
    const same =
      prev.ids.length === this.props.ids.length && prev.ids.every((id) => now.has(id));
    const root = this.props.root.current;
    if (same || this.waiting || !root || prefersReducedMotion()) return null;
    if (typeof root.animate !== "function") return null;
    // A drag settles its own row.
    if (root.querySelector("[data-reorder-lifted]")) return null;
    const list = root.querySelector<HTMLElement>("[role=tablist]");
    if (!list || !prev.ids.some((id) => now.has(id))) return null;

    const start = root.getBoundingClientRect().left;
    const shown = new Set([...prev.ids, afterTabs]);
    const places = new Map<string, Place>();
    const ghosts: Ghost[] = [];
    for (const [id, element] of items(root)) {
      if (!shown.has(id)) continue;
      const { left, width } = element.getBoundingClientRect();
      places.set(id, { left: left - start, width });
      if (id === afterTabs || now.has(id)) continue;
      const at = prev.ids.indexOf(id);
      ghosts.push({
        element: likeness(element),
        left: left - start,
        width,
        next: prev.ids.slice(at + 1),
        previous: prev.ids.slice(0, at).reverse(),
      });
    }
    const scroller = list.parentElement!.offsetWidth;
    this.settle();
    return { places, ghosts, scroller };
  }

  componentDidUpdate(_props: TabMotionProps, _state: object, before: Before | null) {
    if (!before) return;
    this.waiting = true;
    let tries = 0;
    // The strip may be between two pages' bars until the new page has drawn its own.
    const play = () => {
      const root = this.props.root.current;
      if (!this.waiting || !root) return;
      const drawn = root.getBoundingClientRect().width > 0;
      if (!drawn && ++tries < 20) {
        this.frame = requestAnimationFrame(play);
        return;
      }
      this.waiting = false;
      if (drawn) this.slide(root, before);
    };
    queueMicrotask(play);
  }

  componentWillUnmount() {
    this.waiting = false;
    cancelAnimationFrame(this.frame);
    this.settle();
  }

  private settle() {
    for (const animation of this.running) animation.cancel();
    this.running = [];
    this.release?.();
    this.release = undefined;
  }

  private slide(root: HTMLElement, { places, ghosts, scroller }: Before) {
    const list = root.querySelector<HTMLElement>("[role=tablist]");
    if (!list) return;
    const start = root.getBoundingClientRect().left;
    const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0;
    const shown = [...this.props.ids, afterTabs];
    const elements = new Map(items(root));
    const now = new Map<string, Place>();
    for (const id of shown) {
      const rect = elements.get(id)?.getBoundingClientRect();
      if (rect) now.set(id, { left: rect.left - start, width: rect.width });
    }
    const listBox = list.getBoundingClientRect();
    const row = list.parentElement!;
    const narrower = scroller - row.offsetWidth;

    let edge = now.get(shown[0]!)?.left ?? 0;
    for (const id of shown) {
      const element = elements.get(id);
      const to = now.get(id);
      if (!element || !to) continue;
      const from = places.get(id);
      if (from) edge = from.left + from.width + gap;
      // A new tab comes out from behind the tab before it.
      const move = (from ? from.left : edge) - to.left;
      const hidden = Math.max(0, to.width - (from?.width ?? 0));
      const cut = id !== afterTabs && hidden > 0.5;
      if (Math.abs(move) < 0.5 && !cut) continue;
      const round = getComputedStyle(element).borderTopLeftRadius || "0px";
      const clip = (right: number) => (cut ? `inset(0 ${right}px 0 0 round ${round})` : "none");
      this.running.push(
        element.animate(
          [
            { transform: `translateX(${move}px)`, clipPath: clip(hidden), opacity: from ? 1 : 0 },
            { transform: "translateX(0)", clipPath: clip(0), opacity: 1 },
          ],
          slideTiming,
        ),
      );
    }

    const leavings: Animation[] = [];
    for (const { element, left, width, next, previous } of ghosts) {
      const after = next.map((id) => now.get(id)).find(Boolean);
      const beforeIt = previous.map((id) => now.get(id)).find(Boolean);
      const to = after?.left ?? (beforeIt ? beforeIt.left + beforeIt.width + gap : left);
      Object.assign(element.style, {
        position: "absolute",
        top: "0",
        bottom: "0",
        left: `${left - (listBox.left - start)}px`,
        width: `${width}px`,
        minWidth: "0",
        maxWidth: "none",
        margin: "auto 0",
        pointerEvents: "none",
        scrollSnapAlign: "none",
      });
      list.append(element);
      const round = getComputedStyle(element).borderTopLeftRadius || "0px";
      const leaving = element.animate(
        [
          { transform: "translateX(0)", clipPath: `inset(0 0 0 0 round ${round})`, opacity: 1 },
          {
            transform: `translateX(${to - left}px)`,
            clipPath: `inset(0 ${width}px 0 0 round ${round})`,
            opacity: 0,
          },
        ],
        { ...slideTiming, fill: "forwards" },
      );
      leaving.onfinish = () => element.remove();
      leaving.oncancel = () => element.remove();
      leavings.push(leaving);
    }

    // What slides in from past the row's new end would be cut off there, so the row keeps its old
    // end until then without taking the room.
    if (narrower > 0.5) {
      row.style.minWidth = `${scroller}px`;
      row.style.marginRight = `${-narrower}px`;
    }
    this.release = () => {
      row.style.minWidth = "";
      row.style.marginRight = "";
    };
    const { running } = this;
    void Promise.all([...running, ...leavings].map((animation) => animation.finished)).then(
      () => {
        if (this.running !== running) return;
        this.settle();
        // The row measured whether its tabs fit while they were still on their way.
        row.dispatchEvent(new Event("scroll"));
        this.props.onSettled();
      },
      () => undefined,
    );
  }

  render() {
    return this.props.children;
  }
}
