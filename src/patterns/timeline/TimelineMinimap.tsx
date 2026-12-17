// Adapted from T3 Code apps/web/src/components/chat/TimelineMinimap.tsx
// at 3230a8a3. MIT © 2026 T3 Tools Inc. See NOTICE.
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { commitScrollPosition, observeScrollContent } from "../../layout/observe_scroll_content";
import {
  resolveRailHeight,
  resolveTimelineMinimapIndexFromPointer,
  resolveTimelineMinimapMarkCount,
  resolveTimelineMinimapMarkIndex,
  resolveTimelineMinimapTopPercent,
  TIMELINE_MINIMAP_MIN_ITEMS,
  TIMELINE_MINIMAP_TARGET_OFFSET,
} from "./timeline_minimap";
import { forwardWheelToTimeline } from "./timeline_wheel";

export type TimelineMinimapItem = {
  id: string;
  prompt: string;
  answer?: string;
};

type Visible = {
  top: number;
  width: number;
  height: number;
  first: number;
  last: number;
  current: number;
};

function resolveVisible(viewport: HTMLElement, nodes: HTMLElement[]): Visible | null {
  const root = viewport.parentElement;
  if (!root || viewport.scrollHeight <= viewport.clientHeight + 2 || !viewport.clientWidth)
    return null;
  const dock = root.querySelector(":scope > [data-slot=composer-dock]");
  const rect = viewport.getBoundingClientRect();
  const bottom = Math.min(rect.bottom, dock?.getBoundingClientRect().top ?? Infinity);
  const height = bottom - rect.top;
  if (height < 104) return null;

  // Each turn covers its own user message through the next one. Binary search
  // keeps the read cost small even when thousands of turns are loaded.
  const firstAt = (limit: number) => {
    let low = 0,
      high = nodes.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (nodes[mid].getBoundingClientRect().top < limit) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const earliest = firstAt(rect.top - 0.5);
  const atEnd = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 2;
  const last = Math.max(0, firstAt(bottom) - 1);
  return {
    top: rect.top - root.getBoundingClientRect().top,
    height,
    width: rect.width,
    first: Math.max(0, earliest - 1),
    last,
    current: atEnd ? nodes.length - 1 : Math.min(last, earliest),
  };
}

/**
 * A conversation index for a column with a composer scroller and a ComposerDock.
 * Each prompt needs a matching data-message-id inside the scroller. Marks
 * preview a turn on hover or focus. Arrow keys, Home and End choose a turn
 * before Enter jumps to it.
 */
export function TimelineMinimap({
  root,
  items,
}: {
  root: RefObject<HTMLElement | null>;
  items: readonly TimelineMinimapItem[];
}) {
  const [visible, setVisible] = useState<Visible | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);
  const destination = useRef<{ id: string; scrollTop: number } | null>(null);
  const rowRefs = useRef(new Map<string, HTMLElement>());
  const ids = JSON.stringify(items.map((item) => item.id));
  useEffect(() => {
    const viewport = root.current?.querySelector<HTMLElement>(":scope > .misty-scrollbar-composer");
    const keys = JSON.parse(ids) as string[];
    if (!viewport || keys.length < TIMELINE_MINIMAP_MIN_ITEMS) {
      setVisible(null);
      return;
    }
    viewportRef.current = viewport;
    let rows: HTMLElement[] = [];
    const measure = () => {
      if (rows.length !== keys.length || !rows[0]?.isConnected || !rows.at(-1)?.isConnected) {
        const byId = new Map<string, HTMLElement>();
        for (const row of viewport.querySelectorAll<HTMLElement>("[data-message-id]")) {
          if (row.dataset.messageId) byId.set(row.dataset.messageId, row);
        }
        rowRefs.current = byId;
        rows = keys.map((id) => byId.get(id)).filter((row): row is HTMLElement => !!row);
      }
      const next = rows.length === keys.length ? resolveVisible(viewport, rows) : null;
      // Several short final turns can share the same browser-clamped scroll
      // position. Keep stepping through them until the reader moves manually.
      const selected = destination.current;
      if (next && selected) {
        const i = keys.indexOf(selected.id);
        if (i >= next.first && i <= next.last && viewport.scrollTop === selected.scrollTop)
          next.current = i;
        else destination.current = null;
      }
      setVisible((prev) =>
        prev &&
        next &&
        prev.top === next.top &&
        prev.height === next.height &&
        prev.width === next.width &&
        prev.current === next.current &&
        prev.first === next.first &&
        prev.last === next.last
          ? prev
          : next,
      );
    };
    const stop = observeScrollContent(viewport, measure);
    const observer = new ResizeObserver(measure);
    const dock = viewport.parentElement?.querySelector(":scope > [data-slot=composer-dock]");
    if (dock) observer.observe(dock);
    return () => {
      stop();
      observer.disconnect();
      viewportRef.current = null;
      rowRefs.current.clear();
    };
  }, [root, ids]);

  const rail = useRef<HTMLElement>(null);
  const shown = visible !== null && items.length >= TIMELINE_MINIMAP_MIN_ITEMS;
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => {
      if (viewportRef.current) forwardWheelToTimeline(event, viewportRef.current);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [shown]);
  if (!visible || !shown) return null;

  const count = items.length;
  const index = activeId === null ? -1 : items.findIndex((item) => item.id === activeId);
  const active = items[index];
  const current = Math.min(count - 1, visible.current);
  const arrows = visible.width >= 560 && visible.height >= 168;
  const height = resolveRailHeight(count, visible.height);
  // Keep the first and last turn previews clear of the top bar and dock
  // even when a terminal or a split pane leaves little vertical room.
  const previewHeight = Math.min(visible.height - 12, 158);
  const previewInset = Math.max(0, (height + previewHeight + 12 - visible.height) / 2);
  const previewTop = Math.max(
    previewInset,
    Math.min(height - previewInset, (height * index) / (count - 1)),
  );
  const markCount = resolveTimelineMinimapMarkCount(count, height);
  const mark = (i: number) => resolveTimelineMinimapMarkIndex(i, count, markCount);
  const position = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return resolveTimelineMinimapIndexFromPointer({
      itemCount: count,
      railTop: rect.top + 8,
      railHeight: rect.height - 16,
      pointerY: event.clientY,
    });
  };
  const preview = (i: number) => setActiveId(items[Math.max(0, Math.min(count - 1, i))].id);
  const jump = (i: number) => {
    const viewport = viewportRef.current;
    const node = rowRefs.current.get(items[i]?.id);
    if (!viewport || !node || !viewport.contains(node)) return;
    viewport.scrollTop +=
      node.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top -
      TIMELINE_MINIMAP_TARGET_OFFSET;
    destination.current = { id: items[i].id, scrollTop: viewport.scrollTop };
    setVisible((prev) => (prev ? { ...prev, current: i } : prev));
    commitScrollPosition(viewport);
    setActiveId(null);
  };

  return (
    <nav
      ref={rail}
      data-slot="timeline-minimap"
      data-gutter={arrows ? "full" : "compact"}
      aria-label="Conversation timeline"
      className={cn(
        "peer/timeline pointer-events-none absolute left-0 z-10 flex flex-col items-center justify-center gap-0.5 select-none",
        arrows ? "w-8" : "w-5",
      )}
      style={{ top: visible.top, height: visible.height }}
    >
      {arrows && (
        <IconButton
          label="Previous prompt"
          className="pointer-events-auto"
          tooltipSide="right"
          size="sm"
          disabled={current === 0}
          onClick={() => jump(current - 1)}
        >
          <ChevronUp />
        </IconButton>
      )}
      <div className="relative w-full">
        <button
          type="button"
          aria-label={
            active ? `Jump to prompt ${index + 1} of ${count}: ${active.prompt}` : "Jump to prompt"
          }
          className="pointer-events-auto relative block w-full cursor-pointer rounded-md bg-transparent focus-visible:bg-row-hover"
          style={{ height: height + 16 }}
          onBlur={() => setActiveId(null)}
          onFocus={() => preview(current)}
          onMouseMove={(event) => {
            if (event.buttons !== 0) return;
            const i = position(event);
            if (i !== null) preview(i);
          }}
          onMouseLeave={() => setActiveId(null)}
          onClick={(event) => {
            const i = event.detail === 0 ? (index >= 0 ? index : current) : position(event);
            if (i !== null) jump(i);
          }}
          onKeyDownCapture={(event) => {
            if (
              event.defaultPrevented ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.nativeEvent.isComposing
            )
              return;
            const base = index < 0 ? current : index;
            switch (event.key) {
              case "Escape":
                if (!active) return;
                setActiveId(null);
                break;
              case "ArrowDown":
                preview(base + 1);
                break;
              case "ArrowUp":
                preview(base - 1);
                break;
              case "Home":
                preview(0);
                break;
              case "End":
                preview(count - 1);
                break;
              case "Enter":
              case " ":
                jump(base);
                break;
              default:
                return;
            }
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <span className="pointer-events-none absolute inset-y-2 left-1.5 right-1">
            {Array.from({ length: markCount }, (_, i) => {
              const distance = index < 0 ? Infinity : Math.abs(mark(index) - i);
              const inView = i >= mark(visible.first) && i <= mark(visible.last);
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  data-minimap-strip=""
                  data-in-view={inView}
                  style={{
                    top: resolveTimelineMinimapTopPercent(i, markCount) + "%",
                  }}
                  className={cn(
                    "absolute left-0 h-0.5 w-full origin-left -translate-y-1/2 rounded-full motion-safe:transition-transform",
                    distance === 0
                      ? "scale-x-100 bg-cream-bright"
                      : mark(current) === i
                        ? "scale-x-75"
                        : distance === 1
                          ? "scale-x-75"
                          : arrows
                            ? "scale-x-50"
                            : "scale-x-75",
                    distance !== 0 && (inView ? "bg-cream" : "bg-cream-muted/40"),
                  )}
                />
              );
            })}
          </span>
        </button>
        {active && (
          <Surface
            data-slot="timeline-preview"
            tone="card"
            radius="lg"
            edge="hairline"
            aria-hidden="true"
            className="pointer-events-none absolute left-full flex -translate-y-1/2 flex-col gap-1 overflow-hidden p-2.5 shadow-lg"
            style={{
              top: 8 + previewTop,
              width: Math.min(320, visible.width - 52),
              maxHeight: previewHeight,
            }}
          >
            <Text tone="muted" size="meta">
              Prompt {index + 1} of {count}
            </Text>
            <Text tone="bright" size="control" lines={visible.height < 132 ? 1 : 2}>
              {active.prompt}
            </Text>
            {active.answer && visible.height > 180 && (
              <Text tone="muted" size="caption" lines={2}>
                {active.answer}
              </Text>
            )}
          </Surface>
        )}
      </div>
      {arrows && (
        <IconButton
          label="Next prompt"
          className="pointer-events-auto"
          tooltipSide="right"
          size="sm"
          disabled={current >= count - 1}
          onClick={() => jump(current + 1)}
        >
          <ChevronDown />
        </IconButton>
      )}
    </nav>
  );
}
