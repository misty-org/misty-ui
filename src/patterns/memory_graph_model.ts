/** Where memories go inside the brain, and what they are called. The desktop and the phone draw the same graph. */

export type MemoryPart = "now" | "facts" | "past" | "how_tos";

export interface MemoryPartInfo {
  id: MemoryPart;
  name: string;
  /** What it holds, in a few words. */
  line: string;
  /** What it holds and how it ends, for the part's own page. */
  about: string;
  tone: "blue" | "violet" | "amber" | "teal";
}

export const memoryParts: readonly MemoryPartInfo[] = [
  {
    id: "now",
    name: "Now",
    line: "What agents are doing",
    about: "What agents are doing, and what they loaded for it. It empties when the work ends.",
    tone: "blue",
  },
  {
    id: "past",
    name: "Past",
    line: "What happened",
    about:
      "What happened, one line for each finished chat or job. Older ones fade but can still be found.",
    tone: "amber",
  },
  {
    id: "facts",
    name: "Facts",
    line: "What is known",
    about: "What is known about people, projects and topics. A newer fact replaces the old one.",
    tone: "violet",
  },
  {
    id: "how_tos",
    name: "How-tos",
    line: "How things are done",
    about: "How things are done. Agents open one when the work calls for it.",
    tone: "teal",
  },
];

export const memoryPart = (id: MemoryPart): MemoryPartInfo =>
  memoryParts.find((part) => part.id === id) as MemoryPartInfo;

export interface MemoryGraphNode {
  id: string;
  part: MemoryPart;
  label: string;
  /** A person, project or topic. It is drawn larger, with its name, and its facts stand around it. */
  subject?: boolean;
  /** Only the person can see it, so it is drawn hollow. */
  own?: boolean;
  /** When it was learned or happened, ms. */
  at: number;
  /** When a newer one took its place, ms. */
  until?: number;
}

export interface MemoryGraphLink {
  from: string;
  to: string;
  /** `use` joins what an agent is doing to a memory it loaded; `time` joins one event to the next. */
  kind?: "about" | "source" | "time" | "use";
}

export interface MemoryPoint {
  x: number;
  y: number;
}

/** The space the graph is laid out in. */
export const memoryBox = { left: 0, top: 24, width: 400, height: 352 };

/** The brain from its side, the front at the left: stem, brain, and the smaller part low at the back. */
export const memoryOutline = [
  "M232 268C240 300 242 330 234 358L262 358C266 342 262 330 266 318Z",
  "M62 238C28 222 18 170 38 132C56 84 110 48 176 44C250 36 330 62 360 122C384 168 378 214 352 238C330 254 290 250 262 252C230 256 214 276 182 276C140 278 100 262 62 238Z",
  "M258 264C290 250 346 248 358 276C364 306 326 336 288 333C254 330 238 298 258 264Z",
] as const;

interface PartPlace {
  center: MemoryPoint;
  radius: MemoryPoint;
  name: MemoryPoint;
  zoom: number;
}

export const memoryPlaces: Record<MemoryPart, PartPlace> = {
  now: { center: { x: 74, y: 196 }, radius: { x: 26, y: 34 }, name: { x: 62, y: 266 }, zoom: 1.9 },
  facts: { center: { x: 214, y: 122 }, radius: { x: 132, y: 56 }, name: { x: 205, y: 36 }, zoom: 1.3 },
  past: { center: { x: 235, y: 226 }, radius: { x: 108, y: 24 }, name: { x: 142, y: 298 }, zoom: 1.55 },
  how_tos: { center: { x: 305, y: 291 }, radius: { x: 42, y: 32 }, name: { x: 316, y: 354 }, zoom: 2.2 },
};

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** A number from 0 to 1 that is always the same for the same text. */
function chance(text: string): number {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}

function inside(point: MemoryPoint, part: MemoryPart, room = 1): MemoryPoint {
  const { center, radius } = memoryPlaces[part];
  const x = (point.x - center.x) / (radius.x * room);
  const y = (point.y - center.y) / (radius.y * room);
  const far = Math.hypot(x, y);
  if (far <= 1) return point;
  return { x: center.x + (x / far) * radius.x * room, y: center.y + (y / far) * radius.y * room };
}

/** The `at`th of `count` points spread evenly over a part, from its middle outwards. */
function spread(at: number, count: number, part: MemoryPart, room = 1): MemoryPoint {
  const { center, radius } = memoryPlaces[part];
  const far = Math.sqrt((at + 0.5) / Math.max(count, 1)) * room;
  return {
    x: center.x + Math.cos(at * GOLDEN) * far * radius.x,
    y: center.y + Math.sin(at * GOLDEN) * far * radius.y,
  };
}

const byAge = (left: MemoryGraphNode, right: MemoryGraphNode) =>
  left.at - right.at || (left.id < right.id ? -1 : 1);

/**
 * Where each memory stands. The same memories always get the same places, and a new fact joins at the edge of its
 * group, so the brain grows without the rest jumping about.
 */
export function placeMemories(
  nodes: readonly MemoryGraphNode[],
  links: readonly MemoryGraphLink[],
): Map<string, MemoryPoint> {
  const places = new Map<string, MemoryPoint>();
  const of = (part: MemoryPart) =>
    nodes.filter((node) => node.part === part && !node.subject).sort(byAge);

  const subjects = nodes.filter((node) => node.subject).sort(byAge);
  const about = new Map<string, string[]>();
  for (const link of links) {
    if (link.kind !== "about") continue;
    const known = about.get(link.to);
    if (known) known.push(link.from);
    else about.set(link.to, [link.from]);
  }
  const middles = subjects.map((subject) => {
    const turn = chance(subject.id) * Math.PI * 2;
    const far = Math.sqrt(chance(`${subject.id} `)) * 0.92;
    const { center, radius } = memoryPlaces.facts;
    return { x: center.x + Math.cos(turn) * far * radius.x, y: center.y + Math.sin(turn) * far * radius.y };
  });
  // Names that would cover each other are pushed apart. More of them means less room for each.
  const room = Math.min(58, 230 / Math.sqrt(Math.max(subjects.length, 1)));
  for (let round = 0; round < 60; round++) {
    for (let a = 0; a < middles.length; a++) {
      for (let b = a + 1; b < middles.length; b++) {
        const one = middles[a] as MemoryPoint;
        const two = middles[b] as MemoryPoint;
        const x = two.x - one.x || 0.01;
        const y = two.y - one.y || 0.01;
        const far = Math.hypot(x, y);
        if (far >= room) continue;
        const push = (room - far) / far / 2;
        one.x -= x * push;
        one.y -= y * push;
        two.x += x * push;
        two.y += y * push;
      }
    }
    middles.forEach((middle, at) => (middles[at] = inside(middle, "facts")));
  }
  subjects.forEach((subject, at) => places.set(subject.id, middles[at] as MemoryPoint));

  const around = new Map<string, number>();
  const facts = of("facts");
  const loose = facts.filter((fact) => !about.has(fact.id));
  for (const fact of facts) {
    const [first, second] = about.get(fact.id) ?? [];
    const middle = first ? places.get(first) : undefined;
    if (!first || !middle) continue;
    const count = around.get(first) ?? 0;
    around.set(first, count + 1);
    const turn = chance(first) * Math.PI * 2 + count * GOLDEN;
    const far = room * 0.2 + Math.sqrt(count + 1) * Math.min(5.2, room * 0.12);
    const point = { x: middle.x + Math.cos(turn) * far, y: middle.y + Math.sin(turn) * far };
    // One about two things leans towards the second.
    const other = second ? places.get(second) : undefined;
    if (other) {
      point.x += (other.x - point.x) * 0.14;
      point.y += (other.y - point.y) * 0.14;
    }
    places.set(fact.id, inside(point, "facts", 1.12));
  }
  loose.forEach((fact, at) => places.set(fact.id, spread(at, Math.max(loose.length, 24), "facts")));

  // The past runs from the back towards the front, where it is closest to now.
  const past = of("past");
  past.forEach((event, at) => {
    const along = past.length < 2 ? 1 : at / (past.length - 1);
    const thick = Math.min(1, past.length / 60);
    places.set(event.id, {
      x: 340 - 206 * along,
      y: 216 + 26 * along + (at % 2 ? 6 : -6) * (1 - thick) + (chance(event.id) - 0.5) * 40 * thick,
    });
  });
  const howTos = of("how_tos");
  howTos.forEach((howTo, at) => places.set(howTo.id, spread(at, Math.max(howTos.length, 12), "how_tos")));
  const now = of("now");
  now.forEach((work, at) => places.set(work.id, spread(at, Math.max(now.length, 4), "now", 0.8)));
  return places;
}

/** How large a memory is drawn. It gets smaller as its part fills up, so dots never run into each other. */
export function memoryDotSize(node: MemoryGraphNode, count: number): number {
  const full = Math.min(1, Math.max(0.45, Math.sqrt(60 / Math.max(count, 1))));
  if (node.subject) return 7 * Math.max(0.6, full);
  if (node.part === "now") return 6;
  if (node.part === "past") return Math.max(1.6, 2.8 * full);
  return Math.max(1.8, 3.8 * full);
}

/** Whether it was in memory at a moment. */
export const memoryKnownAt = (node: MemoryGraphNode, at: number): boolean =>
  node.at <= at && (node.until === undefined || node.until > at);

/** A memory and everything it is joined to. */
export function memoriesNear(id: string, links: readonly MemoryGraphLink[]): Set<string> {
  const near = new Set([id]);
  for (const link of links) {
    if (link.kind === "time") continue;
    if (link.from === id) near.add(link.to);
    if (link.to === id) near.add(link.from);
  }
  return near;
}

export interface MemoryView {
  scale: number;
  x: number;
  y: number;
}

/** Fits the whole brain, or one part of it, into a space of `width` by `height`. */
export function memoryView(part: MemoryPart | null, width: number, height: number): MemoryView {
  const fit = Math.min(width / memoryBox.width, height / memoryBox.height);
  const middle = part
    ? memoryPlaces[part].center
    : { x: memoryBox.left + memoryBox.width / 2, y: memoryBox.top + memoryBox.height / 2 };
  const scale = fit * (part ? memoryPlaces[part].zoom : 1);
  return { scale, x: width / 2 - middle.x * scale, y: height / 2 - middle.y * scale };
}

/** The memory under a point of the drawing, or nothing. */
export function memoryAt(
  point: MemoryPoint,
  view: MemoryView,
  nodes: readonly MemoryGraphNode[],
  places: ReadonlyMap<string, MemoryPoint>,
  reach: number,
): MemoryGraphNode | null {
  const x = (point.x - view.x) / view.scale;
  const y = (point.y - view.y) / view.scale;
  let best: MemoryGraphNode | null = null;
  let nearest = reach / view.scale;
  for (const node of nodes) {
    const place = places.get(node.id);
    if (!place) continue;
    // A name's dot is larger, so it is hit from further away.
    const far = Math.hypot(place.x - x, place.y - y) - (node.subject ? 4 : 0);
    if (far < nearest) {
      nearest = far;
      best = node;
    }
  }
  return best;
}
