import { useCallback, useEffect, useRef, useState } from "react";
import type { OfficeAgent, OfficeMessage } from "./office_contract";

export interface OfficeSpot {
  agent: OfficeAgent;
  at: "desk" | "lounge";
  /** Where its figure stands. */
  x: number;
  y: number;
}

export interface Walk {
  id: string;
  agent: OfficeAgent;
  from: { x: number; y: number };
  to: { x: number; y: number };
  seconds: number;
}

/** What a page fills in while it opens is not someone walking in. */
const settlesMs = 2_500;
/** More than this at once is a list that changed, not people getting up. */
const mostAtOnce = 6;
const stepsPerSecond = 300;

const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Who is on the way: from a desk to the lounge and back, in from outside, or home. */
export function useOfficeWalks(
  spots: ReadonlyMap<string, OfficeSpot>,
  door: { x: number; y: number } | undefined,
) {
  const [walks, setWalks] = useState<readonly Walk[]>([]);
  const before = useRef<ReadonlyMap<string, OfficeSpot> | null>(null);
  const opened = useRef(0);

  useEffect(() => {
    opened.current = Date.now();
  }, []);

  useEffect(() => {
    const last = before.current;
    before.current = spots;
    if (!last || !door || Date.now() - opened.current < settlesMs || still()) return;
    const going: Walk[] = [];
    const go = (agent: OfficeAgent, from: Walk["from"], to: Walk["to"]) =>
      going.push({
        id: agent.id,
        agent,
        from: { x: from.x, y: from.y },
        to: { x: to.x, y: to.y },
        seconds: Math.min(3, Math.max(0.8, Math.hypot(to.x - from.x, to.y - from.y) / stepsPerSecond)),
      });
    for (const [id, spot] of spots) {
      const was = last.get(id);
      if (!was) go(spot.agent, door, spot);
      else if (was.at !== spot.at) go(spot.agent, was, spot);
    }
    for (const [id, was] of last) if (!spots.has(id)) go(was.agent, was, door);
    if (!going.length || going.length > mostAtOnce) return;
    const moved = new Set(going.map((walk) => walk.id));
    setWalks((current) => [...current.filter((walk) => !moved.has(walk.id)), ...going]);
  }, [door, spots]);

  const arrived = useCallback(
    (walk: Walk) => setWalks((current) => current.filter((item) => item !== walk)),
    [],
  );
  return { walks, arrived };
}

/** The messages in the air. Each flies once, and whoever gets it perks up. */
export function useOfficeMail(
  messages: readonly OfficeMessage[],
  spots: ReadonlyMap<string, OfficeSpot>,
) {
  const [flying, setFlying] = useState<readonly OfficeMessage[]>([]);
  const [perked, setPerked] = useState<Readonly<Record<string, number>>>({});
  const sent = useRef(new Set<string>());
  const here = useRef(spots);
  here.current = spots;

  useEffect(() => {
    const fresh = messages.filter((item) => !sent.current.has(item.id));
    if (!fresh.length) return;
    for (const item of fresh) sent.current.add(item.id);
    if (still()) return;
    const between = fresh.filter(
      (item) => item.from !== item.to && here.current.has(item.from) && here.current.has(item.to),
    );
    if (between.length) setFlying((current) => [...current, ...between]);
  }, [messages]);

  const landed = useCallback((message: OfficeMessage) => {
    setFlying((current) => current.filter((item) => item !== message));
    setPerked((current) => ({ ...current, [message.to]: (current[message.to] ?? 0) + 1 }));
  }, []);
  return { flying, landed, perked };
}
