import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Laptop, Monitor } from "lucide-react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { useIdleMoves } from "../../icons/idle_motion";
import { Popover, PopoverAnchor, PopoverContent } from "../../overlays/Popover";
import type { OfficeAgent, OfficeBuilding, OfficeMessage } from "./office_contract";
import { headerHeight, layOutOffice, type Box, type BuildingBox, type DeskSpot } from "./office_layout";
import { EmptyDesk, helpersBeyond, OfficeDesk, OfficeSitter } from "./OfficeDesk";
import { OfficeFigure, type OfficePose } from "./OfficeFigure";
import { BuildingScene, SofaFront } from "./OfficeScene";
import { useOfficeMail, useOfficeWalks, type OfficeSpot, type Walk } from "./use_office_moves";
import { farZoom, useOfficeZoom } from "./use_office_zoom";
import "./office.css";

export interface OfficeProps {
  /** One for each computer. The first has the lounge. */
  buildings: readonly OfficeBuilding[];
  /** Who sits in each seat of the lounge. A seat keeps its agent, so nobody shifts along. */
  lounge: readonly (OfficeAgent | null)[];
  /** What agents sent each other just now. Each one flies from desk to desk once. */
  messages?: readonly OfficeMessage[];
  /** The card of the agent that was pressed. Omit in ambient/screensaver mode. */
  renderCard?(agent: OfficeAgent, close: () => void): ReactNode;
  /** Wraps a room's empty desk in whatever starts a new agent there. */
  renderNew?(roomId: string, desk: ReactNode): ReactNode;
  /** Name displayed on the brass nameplate of the owner's desk (defaults to "You" when omitted in ambient mode). */
  ownerName?: string;
  /** Non-interactive screensaver mode: scales cleanly to fit the viewport and lets clicks pass through to wake. */
  ambient?: boolean;
}

const stateWords: Record<OfficeAgent["state"], string> = {
  working: "Working",
  needs_you: "Needs you",
  done: "Finished",
  failed: "Failed",
  idle: "Idle",
  offline: "Offline",
};
const dotClass: Record<OfficeAgent["state"], string> = {
  working: "bg-state-working",
  needs_you: "bg-state-waiting",
  done: "bg-state-done",
  failed: "bg-state-failed",
  idle: "bg-state-idle",
  offline: "border border-charcoal-border",
};

const at = ({ x, y, w }: Pick<Box, "x" | "y" | "w">): CSSProperties => ({ left: x, top: y, width: w });

function NameTag({ agent }: { agent: OfficeAgent }) {
  const more = helpersBeyond(agent);
  return (
    <span data-office-tag="" className="flex w-full min-w-0 flex-col items-center px-1">
      <span className="flex max-w-full min-w-0 items-center gap-1.5">
        {agent.state === "idle" ? null : (
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dotClass[agent.state])} />
        )}
        <Text size="caption" weight="medium" tone={agent.state === "offline" ? "muted" : "bright"} className="min-w-0">
          {agent.name}
        </Text>
        {more ? (
          <Text size="micro" tone="muted" className="shrink-0">
            +{more}
          </Text>
        ) : null}
      </span>
      <Text size="micro" tone={agent.state === "needs_you" ? "waiting" : "muted"} className="max-w-full min-w-0">
        {agent.doing}
      </Text>
    </span>
  );
}

function Bubble({ text, far }: { text: string; far: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-0.5 flex max-w-[calc(100%+0.75rem)] -translate-x-1/2 justify-center rounded-lg bg-(--office-ask) px-2.5 py-1 text-(--office-ask-ink)"
    >
      <Text size={far ? "display" : "caption"} weight={far ? "semibold" : "medium"} className="min-w-0">
        {far ? "?" : text}
      </Text>
      <span className="absolute -bottom-1 left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-xs bg-(--office-ask)" />
    </span>
  );
}

function AgentSpot({
  agent,
  box,
  selected,
  resting,
  perk,
  far,
  onPick,
  children,
}: {
  agent: OfficeAgent;
  box: Box;
  selected: boolean;
  resting: boolean;
  perk: number;
  far: boolean;
  onPick(id: string): void;
  children: ReactNode;
}) {
  return (
    <Pressable
      data-office-agent={agent.id}
      data-resting={resting || undefined}
      aria-label={`${agent.name}, ${stateWords[agent.state]}. ${agent.asks || agent.doing}`}
      aria-haspopup="dialog"
      aria-expanded={selected}
      wash="control"
      selected={selected}
      onClick={() => onPick(agent.id)}
      className="absolute flex flex-col items-center rounded-xl pb-1"
      style={at(box)}
    >
      <span key={perk} data-office-perk={perk || undefined} className="block">
        {children}
      </span>
      <NameTag agent={agent} />
      {agent.state === "needs_you" ? <Bubble text={agent.asks || "Needs you"} far={far} /> : null}
    </Pressable>
  );
}

/** How whoever sits in a seat passes the time. The last two are at the table, with coffee. */
const seatPoses: readonly OfficePose[] = ["around", "doze", "around", "doze", "rest", "rest"];

function BuildingHeader({
  building,
  onCycle,
}: {
  building: OfficeBuilding;
  onCycle(ids: readonly string[]): void;
}) {
  const agents = building.rooms.flatMap((room) => room.agents);
  const asking = agents.filter((agent) => agent.state === "needs_you").map((agent) => agent.id);
  const working = agents.filter((agent) => agent.state === "working").length;
  const Icon = building.portable ? Laptop : Monitor;
  return (
    <div className="sticky top-0 z-10 -mx-1 flex items-center gap-3 bg-pane px-1" style={{ height: headerHeight }}>
      <Text bare size="control" tone={building.offline ? "muted" : "bright"} className="flex min-w-0 flex-1 items-center gap-1.5">
        <Icon aria-hidden="true" className="size-(--ui-icon) shrink-0" />
        <Text weight="medium" className="min-w-0">
          {building.name}
        </Text>
      </Text>
      {building.offline ? (
        <Text size="meta" tone="muted">
          Offline
        </Text>
      ) : null}
      {asking.length ? (
        <Button variant="quiet" size="sm" onClick={() => onCycle(asking)}>
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dotClass.needs_you)} />
          <Text tone="waiting">{asking.length === 1 ? "1 needs you" : `${asking.length} need you`}</Text>
        </Button>
      ) : null}
      {working ? (
        <Text bare size="meta" tone="muted" className="flex shrink-0 items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dotClass.working)} />
          {working} working
        </Text>
      ) : null}
    </div>
  );
}

function Sign({ x, y, w, children }: Omit<Box, "h"> & { children: ReactNode }) {
  return (
    <span data-office-tag="" className="pointer-events-none absolute flex min-w-0" style={{ left: x + 18, top: y + 16, width: w }}>
      <Text size="control" weight="semibold" tone="bright" className="min-w-0">
        {children}
      </Text>
    </span>
  );
}

function Corridor({ box, names }: { box: Box; names: readonly string[] }) {
  return (
    <ul
      data-office-tag=""
      aria-label="Rooms with nobody at work"
      className="pointer-events-none absolute flex items-center gap-5 overflow-hidden px-4"
      style={{ ...at(box), height: box.h }}
    >
      {names.map((name, index) => (
        <li key={`${index}-${name}`} className="max-w-40 min-w-0 shrink-0">
          <Text size="meta" tone="muted">
            {name}
          </Text>
        </li>
      ))}
    </ul>
  );
}

const px = (value: number) => `${Math.round(value)}px`;

function Walker({ walk, onArrive }: { walk: Walk; onArrive(walk: Walk): void }) {
  return (
    <svg
      className="office-going pointer-events-none absolute -top-16 -left-9 overflow-visible"
      style={
        {
          "--office-from-x": px(walk.from.x),
          "--office-from-y": px(walk.from.y),
          "--office-to-x": px(walk.to.x),
          "--office-to-y": px(walk.to.y),
          "--office-time": `${walk.seconds}s`,
        } as CSSProperties
      }
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onArrive(walk);
      }}
      width="72"
      height="72"
      viewBox="-36 0 72 72"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="0" cy="69" rx="24" ry="5" fill="var(--office-shadow)" />
      <g className="office-hopping">
        <OfficeFigure agent={walk.agent} pose="go" />
      </g>
    </svg>
  );
}

function Letter({ message, from, to, onLand }: { message: OfficeMessage; from: OfficeSpot; to: OfficeSpot; onLand(message: OfficeMessage): void }) {
  return (
    <svg
      className="office-flying pointer-events-none absolute -top-2 -left-2.5 overflow-visible"
      style={
        {
          "--office-from-x": px(from.x),
          "--office-from-y": px(from.y),
          "--office-mid-x": px((from.x + to.x) / 2),
          "--office-mid-y": px(Math.min(from.y, to.y) - 64),
          "--office-to-x": px(to.x),
          "--office-to-y": px(to.y),
        } as CSSProperties
      }
      onAnimationEnd={() => onLand(message)}
      width="20"
      height="14"
      viewBox="-10 -7 20 14"
      fill="none"
      aria-hidden="true"
    >
      <rect x="-10" y="-7" width="20" height="14" rx="3" fill="var(--tone-working)" />
      <path d="M-7.5 -4L0 2 7.5 -4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BuildingView({
  box,
  lounge,
  selected,
  absent,
  perked,
  idleRests,
  far,
  onPick,
  onCycle,
  renderNew,
  ownerName,
}: {
  box: BuildingBox;
  lounge: OfficeProps["lounge"];
  selected: string | null;
  absent: ReadonlySet<string>;
  perked: Readonly<Record<string, number>>;
  idleRests: boolean;
  far: boolean;
  onPick(id: string): void;
  onCycle(ids: readonly string[]): void;
  renderNew: OfficeProps["renderNew"];
  ownerName?: string;
}) {
  const spot = (agent: OfficeAgent, where: Box, resting: boolean, art: ReactNode) => (
    <AgentSpot
      key={agent.id}
      agent={agent}
      box={where}
      selected={selected === agent.id}
      resting={resting}
      perk={perked[agent.id] ?? 0}
      far={far}
      onPick={onPick}
    >
      {art}
    </AgentSpot>
  );
  const desk = (place: DeskSpot, roomId: string) => {
    const { agent } = place;
    if (agent)
      return spot(
        agent,
        place,
        agent.state === "offline" && idleRests,
        <OfficeDesk agent={agent} scale={place.scale} absent={absent.has(agent.id)} />,
      );
    if (!renderNew) return null;
    return (
      <div key="new" className="absolute" style={at(place)}>
        {renderNew(
          roomId,
          <Pressable wash="control" aria-label="New agent" className="flex w-full flex-col items-center rounded-xl pb-1">
            <EmptyDesk />
            <span data-office-tag="">
              <Text size="caption" tone="muted">
                New agent
              </Text>
            </span>
          </Pressable>,
        )}
      </div>
    );
  };
  const seats = box.lounge?.seats ?? [];
  const seated = (from: number, to: number) =>
    seats.slice(from, to).map((seat, index) => {
      const agent = lounge[from + index];
      if (!agent) return null;
      const pose = seatPoses[from + index] ?? "around";
      return spot(agent, seat, idleRests, <OfficeSitter agent={agent} pose={pose} absent={absent.has(agent.id)} />);
    });
  return (
    <section
      aria-label={box.building.name}
      className="absolute"
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
    >
      <BuildingScene box={box} top={headerHeight} ownerName={ownerName} />
      <BuildingHeader building={box.building} onCycle={onCycle} />
      {box.rows.flat().map((room) => (
        <div key={room.room.id} role="group" aria-label={room.room.name}>
          <Sign x={room.x} y={room.y} w={Math.max(90, Math.min(room.room.name.length * 8 + 12, room.w * 0.6 - 20))}>
            {room.room.name}
          </Sign>
          {room.desks.map((place) => desk(place, room.room.id))}
        </div>
      ))}
      {box.corridor ? <Corridor box={box.corridor} names={box.building.quiet} /> : null}
      {box.lounge ? (
        <div role="group" aria-label="Lounge">
          <Sign x={box.lounge.sofa.x} y={box.lounge.sofa.y} w={90}>
            Lounge
          </Sign>
          {seated(0, 4)}
          <SofaFront lounge={box.lounge} w={box.w} h={box.h} />
          {seated(4, seats.length)}
        </div>
      ) : null}
    </section>
  );
}

function useSize(node: HTMLElement | null): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!node) return;
    const read = () =>
      setSize((cur) =>
        cur.width === node.clientWidth && cur.height === node.clientHeight
          ? cur
          : { width: node.clientWidth, height: node.clientHeight },
      );
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, [node]);
  return size;
}

const margin = 20;

/**
 * All of someone's agents at work, as a floor plan: a building for each computer, a room for each
 * project, a desk for each agent that is working, asking or has just finished, and a lounge with a
 * fixed number of seats for those with nothing to do. What an agent does shows in how it moves and
 * where it looks. Pressing one opens its card. The page scrolls rather than shrink, and pinching
 * brings it closer or farther. In `ambient` mode (used by the screensaver), it fits cleanly inside
 * the viewport and lets clicks pass through to wake.
 *
 * Who gets a desk and who sits in the lounge is the app's to say; it only draws them, and lets them
 * walk from one to the other.
 *
 * `<Office buildings={computers} lounge={seats} renderCard={(agent, close) => <Card … />} />`
 */
export function Office({
  buildings,
  lounge,
  messages = [],
  renderCard,
  renderNew,
  ownerName,
  ambient = false,
}: OfficeProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<HTMLDivElement | null>(null);
  const { width, height } = useSize(page);
  const pinchZoom = useOfficeZoom(scroller);
  const layout = useMemo(
    () => layOutOffice(buildings, Math.max(380, width - 2 * margin)),
    [buildings, width],
  );
  const fitZoom =
    ambient && layout.w > 0 && layout.h > 0 && width > 0 && height > 0
      ? Math.min(1, (width - 2 * margin) / layout.w, (height - 2 * margin) / layout.h)
      : 1;
  const zoom = ambient ? fitZoom : pinchZoom;
  const far = zoom < farZoom;

  const spots = useMemo(() => {
    const all = new Map<string, OfficeSpot>();
    for (const box of layout.buildings) {
      for (const place of box.rows.flat().flatMap((room) => room.desks))
        if (place.agent)
          all.set(place.agent.id, {
            agent: place.agent,
            at: "desk",
            x: box.x + place.x + place.w / 2,
            y: box.y + place.y + 70 * place.scale,
          });
      box.lounge?.seats.forEach((seat, index) => {
        const agent = lounge[index];
        if (agent)
          all.set(agent.id, {
            agent,
            at: "lounge",
            x: box.x + seat.x + seat.w / 2,
            y: box.y + seat.y + 60,
          });
      });
    }
    return all;
  }, [layout, lounge]);
  const door = useMemo(() => {
    const main = layout.buildings[0];
    return main?.lounge && { x: main.x + main.lounge.door.x, y: main.y + main.lounge.door.y };
  }, [layout]);
  const { walks, arrived } = useOfficeWalks(spots, door);
  const { flying, landed, perked } = useOfficeMail(messages, spots);
  const absent = useMemo(() => new Set(walks.map((walk) => walk.id)), [walks]);

  // With nobody at work, those with nothing to do move only now and then, as every idle figure does.
  const busy = [...spots.values()].some(({ agent }) => agent.state === "working" || agent.state === "needs_you");
  const idleRests = !useIdleMoves(!busy) && !busy;

  const [selected, setSelected] = useState<string | null>(null);
  const shown = selected ? spots.get(selected)?.agent : undefined;
  const anchor = useRef<HTMLElement | null>(null);
  const find = useCallback(
    (id: string) =>
      scroller.current?.querySelector<HTMLElement>(`[data-office-agent="${CSS.escape(id)}"]`) ?? null,
    [],
  );
  const pick = useCallback(
    (id: string) => {
      anchor.current = find(id);
      setSelected((current) => (current === id ? null : id));
    },
    [find],
  );
  const close = useCallback(() => setSelected(null), []);
  const cycle = useCallback(
    (ids: readonly string[]) => {
      const next = ids[(ids.indexOf(selected ?? "") + 1) % ids.length]!;
      const node = find(next);
      if (!node) return;
      node.scrollIntoView({ block: "center", inline: "center" });
      anchor.current = node;
      setSelected(next);
    },
    [find, selected],
  );

  const who = [...spots.keys()].join("\n");
  const drawn = width > 0;
  useEffect(() => {
    const root = scroller.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) target.toggleAttribute("data-away", !isIntersecting);
      },
      { root, rootMargin: "80px" },
    );
    for (const node of root.querySelectorAll("[data-office-agent]")) watch.observe(node);
    return () => watch.disconnect();
  }, [who, drawn]);

  const effectiveOwner = ownerName ?? (ambient ? "You" : undefined);

  return (
    <div ref={setPage} className="flex size-full min-h-0 min-w-0 flex-1 flex-col">
      <div
        ref={scroller}
        data-office=""
        data-office-far={far || undefined}
        role="region"
        aria-label="Office"
        className={cn(
          "isolate flex min-h-0 min-w-0 flex-1 p-5 pt-0",
          ambient ? "pointer-events-none items-center justify-center overflow-hidden" : "overflow-auto",
        )}
      >
        {drawn ? (
          <div className="relative m-auto shrink-0" style={{ width: layout.w, height: layout.h, zoom }}>
            {layout.buildings.map((box) => (
              <BuildingView
                key={box.building.id}
                box={box}
                lounge={lounge}
                selected={!ambient && shown ? selected : null}
                absent={absent}
                perked={perked}
                idleRests={idleRests}
                far={far}
                onPick={ambient ? () => {} : pick}
                onCycle={ambient ? () => {} : cycle}
                renderNew={ambient ? undefined : renderNew}
                ownerName={effectiveOwner}
              />
            ))}
            {walks.map((walk) => (
              <Walker key={walk.id} walk={walk} onArrive={arrived} />
            ))}
            {flying.map((message) => {
              const from = spots.get(message.from);
              const to = spots.get(message.to);
              return from && to ? (
                <Letter key={message.id} message={message} from={from} to={to} onLand={landed} />
              ) : null;
            })}
          </div>
        ) : null}
      </div>
      {!ambient && renderCard ? (
        <Popover open={Boolean(shown)} onOpenChange={(open) => (open ? undefined : close())}>
          <PopoverAnchor virtualRef={anchor as React.RefObject<HTMLElement>} />
          {shown ? (
            <PopoverContent
              key={shown.id}
              side="right"
              align="start"
              size="lg"
              aria-label={shown.name}
              onInteractOutside={(event) => {
                // Pressing an agent opens its card, or closes the one that is open.
                const target = event.target;
                if (target instanceof Element && target.closest("[data-office-agent]")) event.preventDefault();
              }}
            >
              {renderCard(shown, close)}
            </PopoverContent>
          ) : null}
        </Popover>
      ) : null}
    </div>
  );
}
