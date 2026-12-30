import { officeSeats, type OfficeAgent, type OfficeBuilding, type OfficeRoom } from "./office_contract";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Up to four people have the large desk. A fuller room has smaller ones, with names just as large. */
const mostLargeDesks = 4;

interface DeskSize {
  scale: number;
  /** The width of one desk with its name. */
  w: number;
  h: number;
  /** From one desk to the next. */
  stepX: number;
  stepY: number;
  side: number;
  top: number;
  bottom: number;
}

const nameHeight = 38;
export const deskArt = { w: 176, h: 122 };

const large: DeskSize = {
  scale: 1,
  w: 176,
  h: deskArt.h + nameHeight,
  stepX: 196,
  stepY: 202,
  side: 36,
  top: 94,
  bottom: 30,
};
const small: DeskSize = {
  scale: 0.72,
  w: 150,
  h: 88 + nameHeight,
  stepX: 160,
  stepY: 164,
  side: 36,
  top: 90,
  bottom: 26,
};

export const headerHeight = 32;
const corridorHeight = 46;
const buildingGap = 30;
const smallestBuilding = 380;
const sofaRoom = { w: 560, h: 322 };
const kitchen = { w: 330, h: 322 };
export const seatBox = { w: 120, h: 142 };

export interface DeskSpot extends Box {
  scale: number;
  /** Nobody sits here: it offers a new agent. */
  agent: OfficeAgent | null;
}

export interface RoomBox extends Box {
  room: OfficeRoom;
  desks: DeskSpot[];
  /** Whether the wall on its right is shared with the next room. */
  hasNext: boolean;
}

export interface LoungeBox {
  sofa: Box;
  kitchen: Box;
  stacked: boolean;
  /** Where each seat is, in the order of the seats. */
  seats: Box[];
  /** The way in from outside. */
  door: { x: number; y: number };
}

export interface BuildingBox extends Box {
  building: OfficeBuilding;
  rows: RoomBox[][];
  corridor?: Box;
  lounge?: LoungeBox;
}

const sizeOf = (room: OfficeRoom) => (room.agents.length > mostLargeDesks ? small : large);

function placesIn(room: OfficeRoom): (OfficeAgent | null)[] {
  const spare = room.offersNew && room.agents.length < mostLargeDesks;
  return spare ? [...room.agents, null] : [...room.agents];
}

function columnsFor(count: number, size: DeskSize, most: number, alone: boolean): number {
  const wanted = size === large ? (alone ? count : Math.min(count, 2)) : Math.max(3, Math.ceil(Math.sqrt(count * 1.8)));
  const fits = Math.floor((most - 2 * size.side - size.w) / size.stepX) + 1;
  return Math.max(1, Math.min(wanted, fits));
}

interface Plan {
  room: OfficeRoom;
  size: DeskSize;
  columns: number;
  places: (OfficeAgent | null)[];
  w: number;
  h: number;
}

function plan(room: OfficeRoom, most: number, alone = false): Plan {
  const size = sizeOf(room);
  const places = placesIn(room);
  const columns = columnsFor(places.length, size, most, alone);
  const rows = Math.ceil(places.length / columns);
  return {
    room,
    size,
    columns,
    places,
    w: 2 * size.side + size.w + (columns - 1) * size.stepX,
    h: size.top + (rows - 1) * size.stepY + size.h + size.bottom,
  };
}

/** Rooms side by side for as long as they fit, in their own order. One with a row to itself uses all of it. */
function rowsOf(plans: readonly Plan[], most: number): Plan[][] {
  const rows: Plan[][] = [];
  let used = 0;
  for (const next of plans) {
    const row = rows[rows.length - 1];
    if (row && used + next.w <= most) {
      row.push(next);
      used += next.w;
    } else {
      rows.push([next]);
      used = next.w;
    }
  }
  return rows.map((row) => {
    if (row.length > 1) return row;
    const spread = plan(row[0]!.room, most, true);
    // Three and one is worse than two and two.
    return spread.columns < spread.places.length && spread.size === large ? row : [spread];
  });
}

function desksIn({ size, columns, places }: Plan, box: Box): DeskSpot[] {
  const rows = Math.ceil(places.length / columns);
  const block = size.top + (rows - 1) * size.stepY + size.h + size.bottom;
  const top = box.y + size.top + (box.h - block) / 2;
  return places.map((agent, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, places.length - row * columns);
    const width = size.w + (inRow - 1) * size.stepX;
    return {
      agent,
      scale: size.scale,
      x: Math.round(box.x + (box.w - width) / 2 + (index % columns) * size.stepX),
      y: Math.round(top + row * size.stepY),
      w: size.w,
      h: size.h,
    };
  });
}

function loungeAt(x: number, y: number, w: number): LoungeBox {
  const stacked = w < sofaRoom.w + kitchen.w;
  const sofaWidth = stacked ? w : Math.round(w * (sofaRoom.w / (sofaRoom.w + kitchen.w)));
  const sofa = { x, y, w: sofaWidth, h: sofaRoom.h };
  const pantry = stacked
    ? { x, y: y + sofaRoom.h, w, h: kitchen.h }
    : { x: x + sofaWidth, y, w: w - sofaWidth, h: kitchen.h };
  const middle = sofa.x + sofa.w / 2;
  const table = tableAt(pantry);
  const onSofa = [-177, -59, 59, 177].map((off) => ({
    ...seatBox,
    x: Math.round(middle + off - seatBox.w / 2),
    y: sofa.y + 80,
  }));
  const atTable = [-100, 100].map((off) => ({
    ...seatBox,
    x: Math.round(table.x + off - seatBox.w / 2),
    y: table.y - 58,
  }));
  return {
    sofa,
    kitchen: pantry,
    stacked,
    seats: [...onSofa, ...atTable].slice(0, officeSeats),
    door: { x: middle, y: sofa.y + sofa.h },
  };
}

export const tableAt = (pantry: Box) => ({ x: pantry.x + pantry.w / 2, y: pantry.y + 210 });

function buildingAt(
  building: OfficeBuilding,
  hasLounge: boolean,
  most: number,
  least = Math.min(smallestBuilding, most),
): BuildingBox {
  const plans = building.rooms.map((room) => plan(room, most));
  const rows = rowsOf(plans, most);
  const widest = Math.max(0, ...rows.map((row) => row.reduce((sum, item) => sum + item.w, 0)));
  const forLounge = hasLounge
    ? most >= sofaRoom.w + kitchen.w
      ? sofaRoom.w + kitchen.w
      : sofaRoom.w
    : 0;
  const w = Math.max(widest, forLounge, least);
  let y = headerHeight;
  const placed = rows.map((row) => {
    const h = Math.max(...row.map((item) => item.h));
    const natural = row.reduce((sum, item) => sum + item.w, 0);
    let x = 0;
    const boxes = row.map((item, index): RoomBox => {
      const last = index === row.length - 1;
      const box = { x, y, w: last ? w - x : Math.round((item.w * w) / natural), h };
      x += box.w;
      return { ...box, room: item.room, desks: desksIn(item, box), hasNext: !last };
    });
    y += h;
    return boxes;
  });
  const out: BuildingBox = { building, rows: placed, x: 0, y: 0, w, h: y };
  if (building.quiet.length || (!rows.length && !hasLounge)) {
    out.corridor = { x: 0, y, w, h: corridorHeight };
    y += corridorHeight;
  }
  if (hasLounge) {
    out.lounge = loungeAt(0, y, w);
    y += sofaRoom.h + (out.lounge.stacked ? kitchen.h : 0);
  }
  out.h = y;
  return out;
}

export interface OfficeLayout {
  w: number;
  h: number;
  buildings: BuildingBox[];
}

/**
 * Where everything stands in the width there is. The first building has the lounge. On a wide page the
 * others stand beside it, otherwise below, and nothing is ever made smaller to fit: the page scrolls.
 */
export function layOutOffice(buildings: readonly OfficeBuilding[], width: number): OfficeLayout {
  const [first, ...others] = buildings;
  if (!first) return { w: 0, h: 0, buildings: [] };
  const beside = others.length > 0 && width >= sofaRoom.w + kitchen.w + buildingGap + smallestBuilding;
  const room = width - buildingGap - (sofaRoom.w + kitchen.w);
  const most = beside ? Math.min(room, 700) : width;
  const alone = others.map((item) => buildingAt(item, false, most));
  const sideWidth = beside ? Math.max(...alone.map((item) => item.w)) : 0;
  // One above the other, they are all as wide as the widest.
  const sides = beside ? others.map((item) => buildingAt(item, false, most, sideWidth)) : alone;
  const main = buildingAt(first, true, beside ? width - buildingGap - sideWidth : width);
  let w = main.w;
  let h = main.h;
  if (beside) {
    let y = 0;
    for (const side of sides) {
      side.x = main.w + buildingGap;
      side.y = y;
      y += side.h + buildingGap;
    }
    w = main.w + buildingGap + sideWidth;
    h = Math.max(h, y - buildingGap);
  } else {
    let x = 0;
    let y = main.h + buildingGap;
    let tallest = 0;
    for (const side of sides) {
      if (x > 0 && x + side.w > Math.max(main.w, width)) {
        x = 0;
        y += tallest + buildingGap;
        tallest = 0;
      }
      side.x = x;
      side.y = y;
      x += side.w + buildingGap;
      tallest = Math.max(tallest, side.h);
      w = Math.max(w, x - buildingGap);
      h = y + tallest;
    }
  }
  return { w, h, buildings: [main, ...sides] };
}
