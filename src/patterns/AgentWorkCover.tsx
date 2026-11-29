import { FastForward } from "lucide-react";
import { useEffect, useRef, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { AgentPulse } from "../display/AgentPulse";
import type { AvatarTone } from "../display/Avatar";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";

/** One agent working in the page under an `AgentWorkCover`. */
export interface AgentAtWork {
  id: string;
  name: string;
  /** Its face at the `sm` size (`AgentFace`), as everywhere else. */
  face: ReactNode;
  /** Its own pastel, the one its face wears. */
  tone: AvatarTone;
  /** What it is doing now, as one short line: "Adding the kick". */
  doing?: string;
}

/** A point over the page, as fractions of its box from its top left. */
export interface CoverSpot {
  x: number;
  y: number;
}

export type AgentWorkCoverProps = {
  /** The agents working in the page, in the order they started. Show the cover only while there are some. */
  agents: AgentAtWork[];
  /** The rest of the agents' work runs without the pointer's motion. */
  fast: boolean;
  /** The pulse stops while the page can't be seen. */
  paused?: boolean;
  onTakeOver(): void;
  onStop(): void;
  onSpeedUp(): void;
  /** The person scrolled over the page, in CSS pixels; the page scrolls under the cover. */
  onScroll?(dx: number, dy: number): void;
  /** The person dragged over the page's text, from one spot to another; the page selects it. */
  onSelect?(from: CoverSpot, to: CoverSpot): void;
  /** The person copied while they had text selected in the page. */
  onCopy?(): void;
  /** Layout only. */
  className?: string;
};

function sentence(agents: AgentAtWork[]): string {
  if (agents.length === 1) {
    const only = agents[0];
    return only.doing ? `${only.name}: ${only.doing.charAt(0).toLowerCase()}${only.doing.slice(1)}` : `${only.name} is working`;
  }
  const names = agents.map((agent) => agent.name);
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are working`;
}

/**
 * The page while agents work in it: it glows in their colors (`AgentPulse`), and the person's
 * clicks and typing don't reach it, so nothing an agent does is knocked off course. Scrolling and
 * selecting text still go through (`onScroll`, `onSelect`, `onCopy`). Hovering over the page shows
 * a bar at its bottom: the agents' faces, what they are doing, Speed up, Take over and Stop. It
 * fills its positioned parent, over the page. It is one of two things allowed to float over the
 * work (with popups), for an agent at work only. Once the person takes over, the cover goes and the
 * page is theirs.
 *
 * `<AgentWorkCover agents={[{ id: "otto", name: "Otto", face, tone: "teal", doing: "Adding the kick" }]} … />`
 */
export function AgentWorkCover(props: AgentWorkCoverProps) {
  const start = useRef<CoverSpot | null>(null);
  const selected = useRef(false);
  const frame = useRef(0);
  const wheel = useRef({ dx: 0, dy: 0 });
  const onCopy = props.onCopy;
  useEffect(() => {
    if (!onCopy) return;
    const copy = (event: KeyboardEvent) => {
      if (!selected.current || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "c") return;
      event.preventDefault();
      onCopy();
    };
    window.addEventListener("keydown", copy);
    return () => window.removeEventListener("keydown", copy);
  }, [onCopy]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  if (!props.agents.length) return null;

  const spotOf = (event: PointerEvent<HTMLDivElement>): CoverSpot => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1),
      y: Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1),
    };
  };
  const scroll = (event: WheelEvent<HTMLDivElement>) => {
    if (!props.onScroll) return;
    wheel.current.dx += event.deltaX;
    wheel.current.dy += event.deltaY;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const { dx, dy } = wheel.current;
      wheel.current = { dx: 0, dy: 0 };
      props.onScroll?.(dx, dy);
    });
  };

  return (
    <div
      data-slot="agent-work-cover"
      className={cn("group/cover absolute inset-0 cursor-default select-none", props.className)}
      onWheel={scroll}
      onPointerDown={(event) => {
        if (event.button !== 0 || !props.onSelect) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = spotOf(event);
        selected.current = false;
        props.onSelect(start.current, start.current);
      }}
      onPointerMove={(event) => {
        if (!start.current || !props.onSelect) return;
        selected.current = true;
        props.onSelect(start.current, spotOf(event));
      }}
      onPointerUp={() => {
        start.current = null;
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <AgentPulse kind="glow" tones={props.agents.map((agent) => agent.tone)} paused={props.paused} />
      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center opacity-0 transition-opacity duration-150 group-hover/cover:opacity-100 motion-reduce:transition-none">
        <Surface
          tone="card"
          edge="strong"
          radius="xl"
          className="pointer-events-auto flex h-12 max-w-[calc(100%-2.25rem)] items-center gap-2 pr-2 pl-3"
          onPointerDown={(event: PointerEvent<HTMLDivElement>) => event.stopPropagation()}
        >
          <span aria-hidden="true" className="flex flex-none items-center -space-x-1">
            {props.agents.slice(0, 3).map((agent) => (
              <span key={agent.id} className="flex rounded-full ring-2 ring-charcoal-card">
                {agent.face}
              </span>
            ))}
          </span>
          <Text size="control" className="min-w-0 flex-1 pr-1">
            {sentence(props.agents)}
          </Text>
          <IconButton label="Speed up" aria-pressed={props.fast} onClick={props.onSpeedUp}>
            <FastForward />
          </IconButton>
          <Button variant="primary" widthOf={["Take over"]} onClick={props.onTakeOver}>
            Take over
          </Button>
          <Button variant="quiet" onClick={props.onStop}>
            Stop
          </Button>
        </Surface>
      </div>
    </div>
  );
}
