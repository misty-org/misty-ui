import { createDragPreview, createGroupDragPreview } from "./pointer_drag_preview";
import { startReorderMotion, settleReorderMotion } from "./pointer_reorder_motion";
import {
  contains,
  dragFor,
  dropTargets,
  visibleRect,
  type DropTarget,
  type ReorderDrag,
  type ReorderHit,
} from "./pointer_drop_targets";
import type { PointerEvent as ReactPointerEvent } from "react";

let cancelCurrent: (() => void) | undefined;

/**
 * `outlivesSource` keeps the drag going when the pressed element leaves the page, as the items
 * of a folder do when the drag opens another folder under the pointer. `onLeave` ends the drag
 * once the pointer leaves the window, so the caller can hand it to the system's own drag.
 */
export function startGesture(
  event: ReactPointerEvent<HTMLElement>,
  drag: ReorderDrag,
  onLift?: () => () => void,
  options?: { outlivesSource?: boolean; onLeave?: () => void },
) {
  const outlives = options?.outlivesSource === true;
  let restorePresentation: (() => void) | undefined;
  let motion: ReturnType<typeof startReorderMotion>;
  cancelCurrent?.();
  settleReorderMotion();
  const source = (event.target as Element).closest<HTMLElement>("[data-reorder-handle]")!;
  const surface =
    source.closest<HTMLElement>("[data-reorder-preview]") ??
    source.querySelector<HTMLElement>("[data-reorder-preview]") ??
    source;
  const surfaceRect = surface.getBoundingClientRect();
  const offset =
    drag.scope === "workspace-panes"
      ? { x: -12, y: -12 }
      : { x: event.clientX - surfaceRect.left, y: event.clientY - surfaceRect.top };
  const pointerId = event.pointerId;
  const origin = { x: event.clientX, y: event.clientY };
  let point = origin,
    active = false,
    ended = false,
    frame = 0;
  let current: { target: DropTarget; hit: ReorderHit } | undefined;
  let shield: HTMLDivElement | undefined,
    preview: HTMLDivElement | undefined,
    indicator: HTMLDivElement | undefined;
  const announce = (message: string) => {
    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("role", "status");
    document.body.append(live);
    setTimeout(() => {
      live.textContent = message;
    }, 0);
    setTimeout(() => live.remove(), 1800);
  };
  const stop = (commit = false) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    if (motion && current?.target.element === motion.list) {
      const at = motion.dropAt();
      current = at
        ? { ...current, hit: { ...current.hit, id: at.target, after: at.after, onto: at.onto } }
        : undefined;
    }
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", cancel, true);
    window.removeEventListener("blur", cancel);
    window.removeEventListener("keydown", key, true);
    document.removeEventListener("visibilitychange", visibility);
    source.removeEventListener("lostpointercapture", lost);
    source.removeEventListener("dragstart", preventNative);
    try {
      if (source.hasPointerCapture?.(pointerId)) source.releasePointerCapture(pointerId);
    } catch {
    }
    restorePresentation?.();
    restorePresentation = undefined;
    shield?.remove();
    if (!motion) preview?.remove();
    indicator?.remove();
    delete surface.dataset.reorderDragging;
    if (active) {
      delete document.documentElement.dataset.pointerDragging;
      window.dispatchEvent(new CustomEvent("misty:pointer-reorder", { detail: false }));
      // It runs a moment later, when the page can be gone.
      const page = window;
      const releaseClickGuard = () => {
        page.removeEventListener("click", suppressClick, true);
        page.removeEventListener("pointerdown", releaseClickGuard, true);
      };
      const suppressClick = (click: MouseEvent) => {
        if (click.detail === 0) return;
        click.preventDefault();
        click.stopImmediatePropagation();
        releaseClickGuard();
      };
      window.addEventListener("click", suppressClick, true);
      window.addEventListener("pointerdown", releaseClickGuard, true);
      setTimeout(releaseClickGuard, 500);
      announce(commit && current ? `${drag.label} moved.` : "Reordering cancelled.");
    }
    cancelCurrent = undefined;
    motion?.finish(preview);
    const dropped = current && dragFor(drag, current.target.scope);
    if (commit && active && current && dropped && dropTargets.has(current.target))
      current.target.drop(dropped, current.hit);
  };
  const cancel = () => stop();
  const lost = () => {
    if (!outlives || source.isConnected) cancel();
  };
  const preventNative = (e: Event) => {
    e.preventDefault();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancel();
    }
  };
  const visibility = () => {
    if (document.hidden) cancel();
  };
  const update = () => {
    if (!source.isConnected && !outlives) return cancel();
    current = undefined;
    const placement = motion?.placement(point, offset);
    const hitPoint = (target: DropTarget) =>
      target.element === motion?.list && placement
        ? { x: placement.hitX, y: placement.hitY }
        : point;
    const candidates = [...dropTargets]
      .filter(
        (t) =>
          dragFor(drag, t.scope) !== null &&
          t.element.isConnected &&
          contains(visibleRect(t.element), hitPoint(t).x, hitPoint(t).y),
      )
      .sort((a, b) => {
        const ar = a.element.getBoundingClientRect(),
          br = b.element.getBoundingClientRect();
        return ar.width * ar.height - br.width * br.height;
      });
    for (const target of candidates) {
      const at = hitPoint(target);
      const hit = target.hit(at.x, at.y, dragFor(drag, target.scope)!);
      if (hit) {
        current = { target, hit };
        break;
      }
    }
    motion?.follow(
      current?.target.element === motion.list ? current.hit.id : undefined,
      current?.hit.after ?? false,
      point,
    );
    if (preview) {
      preview.style.left = `${Math.max(0, Math.min(placement?.left ?? point.x - offset.x, window.innerWidth - preview.offsetWidth))}px`;
      preview.style.top = `${Math.max(0, Math.min(placement?.top ?? point.y - offset.y, window.innerHeight - preview.offsetHeight))}px`;
    }
    if (indicator) {
      indicator.hidden = !current || current.target.element === motion?.list;
      const label = current?.hit.label;
      indicator.classList.toggle("pointer-dock-indicator", Boolean(label));
      if (indicator.dataset.label !== (label ?? "")) {
        indicator.dataset.label = label ?? "";
        indicator.replaceChildren();
        if (label) {
          const pill = document.createElement("span");
          pill.className = "pointer-dock-label";
          pill.textContent = label;
          indicator.append(pill);
        }
      }
      if (current && label) {
        const r = current.hit.previewRect ?? current.hit.rect;
        Object.assign(indicator.style, {
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
          opacity: "",
          border: "",
          borderRadius: "",
        });
      } else if (current) {
        const { rect, after, axis } = current.hit;
        const r = current.hit.previewRect ?? rect;
        Object.assign(
          indicator.style,
          drag.scope === "workspace-panes" || current.hit.box
            ? {
                left: `${r.left}px`,
                top: `${r.top}px`,
                width: `${r.width}px`,
                height: `${r.height}px`,
                opacity: "0.2",
                border: "1px solid currentColor",
                borderRadius: drag.scope === "workspace-panes" ? "var(--radius-xl)" : "",
              }
            : axis === "x"
              ? {
                  left: `${after ? r.right : r.left}px`,
                  top: `${r.top}px`,
                  width: "2px",
                  height: `${r.height}px`,
                }
              : {
                  left: `${r.left}px`,
                  top: `${after ? r.bottom : r.top}px`,
                  width: `${r.width}px`,
                  height: "2px",
                },
        );
      }
    }
    let scroll = current?.target.element;
    while (scroll && scroll !== document.body) {
      const style = getComputedStyle(scroll),
        r = scroll.getBoundingClientRect();
      const speed = (position: number, start: number, end: number) =>
        position < start + 28
          ? -Math.ceil((start + 28 - position) / 4)
          : position > end - 28
            ? Math.ceil((position - end + 28) / 4)
            : 0;
      let moved = false;
      if (/(auto|scroll)/.test(style.overflowY) && scroll.scrollHeight > scroll.clientHeight) {
        const before = scroll.scrollTop;
        scroll.scrollTop += speed(point.y, r.top, r.bottom);
        moved = before !== scroll.scrollTop;
      }
      if (/(auto|scroll)/.test(style.overflowX) && scroll.scrollWidth > scroll.clientWidth) {
        const before = scroll.scrollLeft;
        scroll.scrollLeft += speed(point.x, r.left, r.right);
        moved ||= before !== scroll.scrollLeft;
      }
      if (moved) break;
      scroll = scroll.parentElement ?? undefined;
    }
  };
  const tick = () => {
    if (ended || !active) return;
    update();
    if (!ended) frame = requestAnimationFrame(tick);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    if (e.buttons === 0) return cancel();
    point = { x: e.clientX, y: e.clientY };
    if (
      active &&
      options?.onLeave &&
      (point.x < 0 || point.y < 0 || point.x >= window.innerWidth || point.y >= window.innerHeight)
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancel();
      options.onLeave();
      return;
    }
    if (!active && Math.hypot(point.x - origin.x, point.y - origin.y) >= 6) {
      active = true;
      try {
        source.setPointerCapture?.(pointerId);
      } catch {
      }
      window.getSelection()?.removeAllRanges();
      document.documentElement.dataset.pointerDragging = "true";
      if (drag.scope === "workspace-panes") {
        preview = document.createElement("div");
        preview.className = "pointer-reorder-preview pointer-pane-title";
        preview.textContent = drag.label;
        preview.setAttribute("aria-hidden", "true");
      } else {
        preview = createDragPreview(surface).preview;
      }
      const list = surface.closest<HTMLElement>('[data-reorder-animated="true"]');
      const together =
        list && drag.ids && drag.ids.length > 1
          ? [...list.querySelectorAll<HTMLElement>("[data-reorder-item]")].filter(
              (item) =>
                item.closest("[data-reorder-list]") === list &&
                drag.ids!.includes(item.dataset.reorderItem!),
            )
          : [];
      if (together.length > 1) preview = createGroupDragPreview(together).preview;
      if (list) {
        motion = startReorderMotion(
          surface,
          drag.ids ?? [drag.id],
          list.dataset.reorderAxis === "y" ? "y" : "x",
        );
        preview.classList.add("pointer-reorder-tab-preview");
        const lifted = together.length > 1 ? [...preview.children] : [preview.firstElementChild];
        for (const item of lifted)
          if (item instanceof HTMLElement) item.style.backgroundColor = "var(--color-charcoal-bg)";
      }
      restorePresentation = onLift?.();
      surface.dataset.reorderDragging = "true";
      window.dispatchEvent(new CustomEvent("misty:pointer-reorder", { detail: true }));
      shield = document.createElement("div");
      shield.className = "pointer-reorder-shield";
      shield.setAttribute("aria-hidden", "true");
      document.body.append(shield);
      document.body.append(preview);
      indicator = document.createElement("div");
      indicator.className = "pointer-reorder-indicator";
      document.body.append(indicator);
      announce(`Moving ${drag.label}. Escape cancels.`);
      tick();
    }
    if (active) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    if (active) {
      point = { x: e.clientX, y: e.clientY };
      update();
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    stop(true);
  };
  window.addEventListener("pointermove", move, { capture: true, passive: false });
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", cancel, true);
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", key, true);
  document.addEventListener("visibilitychange", visibility);
  source.addEventListener("lostpointercapture", lost);
  source.addEventListener("dragstart", preventNative);
  cancelCurrent = cancel;
  return cancel;
}
