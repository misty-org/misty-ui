import { useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { cn } from "../class_names";
import {
  memoriesNear,
  memoryAt,
  memoryDotSize,
  memoryKnownAt,
  memoryOutline,
  memoryParts,
  memoryPlaces,
  memoryView,
  placeMemories,
  type MemoryGraphLink,
  type MemoryGraphNode,
  type MemoryPart,
  type MemoryPoint,
  type MemoryView,
} from "./memory_graph_model";

export * from "./memory_graph_model";

export interface MemoryGraphProps {
  nodes: readonly MemoryGraphNode[];
  links: readonly MemoryGraphLink[];
  /** The moment shown, ms. Leave it out for now. */
  at?: number;
  /** The part zoomed into, or null for the whole brain. */
  part?: MemoryPart | null;
  onPartChange?: (part: MemoryPart | null) => void;
  /** The open memory. What it is joined to stays lit and the rest steps back. */
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** The memory under the pointer, for a line of text beside the graph. */
  onPointAt?: (id: string | null) => void;
  /** Layout only: size and placement. */
  className?: string;
}

const EASE_MS = 420;
const FADE_MS = 260;
const REACH = 12;
const MAX_ZOOM = 9;

const linkStrength = { about: 0.42, source: 0.1, time: 0.2, use: 0.65 } as const;

interface Colors {
  fill: string;
  edge: string;
  line: string;
  text: string;
  page: string;
  parts: Record<MemoryPart, string>;
}

function readColors(root: HTMLElement): Colors {
  const read = (name: string) =>
    getComputedStyle(root.querySelector<HTMLElement>(`[data-color=${name}]`) ?? root).color;
  return {
    fill: read("fill"),
    edge: read("edge"),
    line: read("line"),
    text: read("text"),
    page: read("page"),
    parts: { now: read("now"), past: read("past"), facts: read("facts"), how_tos: read("how_tos") },
  };
}

/**
 * Memory as a growing brain: each dot is one memory, each line a real link between two, and the four parts stand
 * where they would in a head seen from the side. Filled dots are shared, hollow ones only the person's, how-tos are
 * small squares, and people, projects and topics are the large named ones. Clicking a part's name zooms into it,
 * scrolling zooms and dragging moves. A canvas says nothing to a screen reader, so the page always shows the same
 * memories as a list beside it.
 *
 * ```tsx
 * <MemoryGraph nodes={nodes} links={links} part={part} onPartChange={setPart}
 *   selectedId={openId} onSelect={setOpenId} at={day} className="min-h-0 flex-1" />
 * ```
 */
export function MemoryGraph({
  nodes,
  links,
  at = Number.POSITIVE_INFINITY,
  part = null,
  onPartChange,
  selectedId = null,
  onSelect,
  onPointAt,
  className,
}: MemoryGraphProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [pointed, setPointed] = useState<string | null>(null);
  const [moved, setMoved] = useState<MemoryView | null>(null);
  const shownView = useRef<MemoryView | null>(null);
  const opacity = useRef(new Map<string, number>());
  const drag = useRef<{ from: MemoryPoint; view: MemoryView; far: boolean } | null>(null);

  const places = useMemo(() => placeMemories(nodes, links), [nodes, links]);
  const known = useMemo(() => nodes.filter((node) => memoryKnownAt(node, at)), [nodes, at]);
  const counts = useMemo(() => {
    const out: Record<MemoryPart, number> = { now: 0, past: 0, facts: 0, how_tos: 0 };
    for (const node of nodes) out[node.part] += 1;
    return out;
  }, [nodes]);
  const lit = useMemo(() => {
    const id = pointed ?? selectedId;
    return id && places.has(id) ? memoriesNear(id, links) : null;
  }, [pointed, selectedId, places, links]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A part or a new size takes over from where the person had dragged to.
  useEffect(() => setMoved(null), [part, size]);

  const goal = moved ?? memoryView(part, size.width, size.height);

  useEffect(() => {
    const surface = canvas.current;
    const context = surface?.getContext?.("2d");
    if (!surface || !context || !root.current || size.width === 0) return;
    const colors = readColors(root.current);
    const ratio = window.devicePixelRatio || 1;
    surface.width = Math.round(size.width * ratio);
    surface.height = Math.round(size.height * ratio);
    const still =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const start = shownView.current ?? goal;
    const began = performance.now();
    let last = began;
    let frame = 0;
    const shown = new Set(known.map((node) => node.id));
    const font = getComputedStyle(root.current).fontFamily;

    const draw = (now: number) => {
      // Dragging follows the pointer. Everything else eases.
      const share = still || moved ? 1 : Math.min(1, (now - began) / EASE_MS);
      const eased = 1 - (1 - share) ** 3;
      const view = {
        scale: start.scale + (goal.scale - start.scale) * eased,
        x: start.x + (goal.x - start.x) * eased,
        y: start.y + (goal.y - start.y) * eased,
      };
      shownView.current = view;
      const step = still ? 1 : (now - last) / FADE_MS;
      last = now;
      let fading = false;
      const visible = (id: string) => opacity.current.get(id) ?? 0;
      for (const node of nodes) {
        const want = shown.has(node.id) ? 1 : 0;
        const have = visible(node.id);
        if (have === want) continue;
        const next = want > have ? Math.min(want, have + step) : Math.max(want, have - step);
        opacity.current.set(node.id, next);
        fading ||= next !== want;
      }

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, size.width, size.height);
      context.setTransform(
        ratio * view.scale,
        0,
        0,
        ratio * view.scale,
        ratio * view.x,
        ratio * view.y,
      );
      context.lineWidth = 1 / view.scale;
      context.fillStyle = colors.fill;
      context.strokeStyle = colors.edge;
      if (typeof Path2D !== "undefined") {
        for (const shape of memoryOutline) {
          const path = new Path2D(shape);
          context.fill(path);
          context.stroke(path);
        }
      }
      for (const link of links) {
        const from = places.get(link.from);
        const to = places.get(link.to);
        const seen = Math.min(visible(link.from), visible(link.to));
        if (!from || !to || seen === 0) continue;
        const kind = link.kind ?? "about";
        const near = lit?.has(link.from) && lit.has(link.to) && kind !== "time";
        context.globalAlpha = seen * (near ? 0.95 : linkStrength[kind] * (lit ? 0.15 : part ? 0.6 : 1));
        context.strokeStyle = kind === "use" ? colors.parts.now : colors.line;
        context.lineWidth = (kind === "use" || near ? 1.2 : 0.8) / Math.sqrt(view.scale);
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.stroke();
      }
      const names: MemoryGraphNode[] = [];
      for (const node of nodes) {
        const place = places.get(node.id);
        const seen = visible(node.id);
        if (!place || seen === 0) continue;
        const back = lit ? !lit.has(node.id) : part !== null && node.part !== part;
        context.globalAlpha = seen * (back ? 0.18 : 1);
        const radius = memoryDotSize(node, counts[node.part]) / view.scale ** 0.35;
        const color = colors.parts[node.part];
        context.beginPath();
        if (node.part === "how_tos") {
          context.roundRect?.(place.x - radius, place.y - radius, radius * 2, radius * 2, radius / 2);
        } else {
          context.arc(place.x, place.y, radius, 0, Math.PI * 2);
        }
        context.fillStyle = node.own ? colors.fill : color;
        context.fill();
        if (node.own) {
          context.strokeStyle = color;
          context.lineWidth = Math.min(1.4, radius * 0.45);
          context.stroke();
        }
        if (node.part === "now" || node.id === selectedId) {
          context.globalAlpha *= 0.5;
          context.strokeStyle = color;
          context.lineWidth = 1;
          context.beginPath();
          context.arc(place.x, place.y, radius * 1.7, 0, Math.PI * 2);
          context.stroke();
        }
        if (node.subject) names.push(node);
      }
      // Names keep their size on screen, so they are drawn without the zoom.
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = `500 11px ${font}`;
      context.textAlign = "center";
      context.textBaseline = "top";
      context.lineJoin = "round";
      const taken: { left: number; right: number; top: number; bottom: number }[] = [];
      const wanted = (node: MemoryGraphNode) => (lit?.has(node.id) ? 1 : 0);
      for (const node of names.sort((a, b) => wanted(b) - wanted(a))) {
        const place = places.get(node.id) as MemoryPoint;
        const x = place.x * view.scale + view.x;
        const y =
          (place.y + memoryDotSize(node, counts.facts) / view.scale ** 0.35) * view.scale + view.y + 3;
        const half = context.measureText(node.label).width / 2 + 2;
        const box = { left: x - half, right: x + half, top: y, bottom: y + 13 };
        // Two names never cover each other. Zooming in makes room for more.
        if (
          taken.some(
            (other) =>
              box.left < other.right &&
              box.right > other.left &&
              box.top < other.bottom &&
              box.bottom > other.top,
          )
        ) {
          continue;
        }
        taken.push(box);
        const back = lit ? !lit.has(node.id) : part !== null && node.part !== part;
        context.globalAlpha = visible(node.id) * (back ? 0.25 : 1);
        context.lineWidth = 3;
        context.strokeStyle = colors.page;
        context.strokeText(node.label, x, y);
        context.fillStyle = colors.text;
        context.fillText(node.label, x, y);
      }
      context.globalAlpha = 1;
      placeNames(view);
      if (share < 1 || fading) frame = requestAnimationFrame(draw);
    };

    const placeNames = (view: MemoryView) => {
      for (const info of memoryParts) {
        const name = root.current?.querySelector<HTMLElement>(`[data-part=${info.id}]`);
        const point = memoryPlaces[info.id].name;
        if (name) {
          name.style.transform = `translate(${point.x * view.scale + view.x}px, ${point.y * view.scale + view.y}px) translate(-50%, -50%)`;
        }
      }
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
    // `goal` is made anew on each render, so its numbers are compared instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, links, places, known, counts, lit, part, selectedId, size, goal.scale, goal.x, goal.y, moved]);

  const pointOf = (event: PointerEvent | WheelEvent): MemoryPoint => {
    const box = canvas.current?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };
  const under = (point: MemoryPoint) =>
    memoryAt(point, shownView.current ?? goal, known, places, REACH);

  const point = (id: string | null) => {
    if (id === pointed) return;
    setPointed(id);
    onPointAt?.(id);
  };

  return (
    <div ref={root} data-slot="memory-graph" className={cn("relative overflow-hidden", className)}>
      <span hidden>
        <i data-color="fill" className="text-row-hover" />
        <i data-color="edge" className="text-cream/12" />
        <i data-color="line" className="text-cream-muted" />
        <i data-color="text" className="text-cream" />
        <i data-color="page" className="text-charcoal-bg" />
        <i data-color="now" className="text-tone-blue" />
        <i data-color="past" className="text-tone-amber" />
        <i data-color="facts" className="text-tone-violet" />
        <i data-color="how_tos" className="text-tone-teal" />
      </span>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Graph of ${known.length} memories. The list beside it has the same ones.`}
        className={cn("absolute inset-0 size-full touch-none", pointed && "cursor-pointer")}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          drag.current = { from: pointOf(event), view: shownView.current ?? goal, far: false };
        }}
        onPointerMove={(event) => {
          const now = pointOf(event);
          const held = drag.current;
          if (!held) return point(under(now)?.id ?? null);
          const x = now.x - held.from.x;
          const y = now.y - held.from.y;
          held.far ||= Math.hypot(x, y) > 4;
          if (held.far) setMoved({ ...held.view, x: held.view.x + x, y: held.view.y + y });
        }}
        onPointerUp={(event) => {
          const held = drag.current;
          drag.current = null;
          if (held && !held.far) onSelect?.(under(pointOf(event))?.id ?? null);
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => point(null)}
        onWheel={(event) => {
          const view = shownView.current ?? goal;
          const whole = memoryView(null, size.width, size.height).scale;
          const middle = pointOf(event);
          const scale = Math.min(
            whole * MAX_ZOOM,
            Math.max(whole, view.scale * Math.exp(-event.deltaY * 0.0022)),
          );
          if (scale === whole) return setMoved(memoryView(null, size.width, size.height));
          const by = scale / view.scale;
          setMoved({
            scale,
            x: middle.x - (middle.x - view.x) * by,
            y: middle.y - (middle.y - view.y) * by,
          });
        }}
      />
      {memoryParts.map((info) => (
        <button
          key={info.id}
          type="button"
          data-part={info.id}
          aria-pressed={part === info.id}
          aria-label={`${info.name}: ${info.line}`}
          onClick={() => onPartChange?.(part === info.id ? null : info.id)}
          className={cn(
            "absolute top-0 left-0 rounded-md px-1.5 py-0.5 text-meta font-medium outline-none",
            "hover:bg-row-hover focus-visible:ring-2 focus-visible:ring-cream/40",
            part !== null && part !== info.id && "opacity-40",
            {
              blue: "text-tone-blue",
              violet: "text-tone-violet",
              amber: "text-tone-amber",
              teal: "text-tone-teal",
            }[info.tone],
          )}
        >
          {info.name}
        </button>
      ))}
    </div>
  );
}

const dotTone: Record<MemoryPart, string> = {
  now: "border-tone-blue bg-tone-blue",
  past: "border-tone-amber bg-tone-amber",
  facts: "border-tone-violet bg-tone-violet",
  how_tos: "border-tone-teal bg-tone-teal",
};

/** A memory's dot as the graph draws it, for a row that names the same memory: hollow when only the person sees it. */
export function MemoryDot({ part, own = false }: { part: MemoryPart; own?: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-slot="memory-dot"
      className={cn(
        "inline-block size-2 shrink-0 border-[1.5px]",
        part === "how_tos" ? "rounded-[2px]" : "rounded-full",
        dotTone[part],
        own && "bg-transparent",
      )}
    />
  );
}
