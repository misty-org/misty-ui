import { useId } from "react";
import { hashSeed } from "../../icons/bot_sprites";
import { DeskPlant, ManagerDesk, Mug } from "./OfficeDesk";
import { tableAt, type Box, type BuildingBox, type LoungeBox, type RoomBox } from "./office_layout";

const wallHeight = 58;

function Floor({ x, y, w, h, pattern, dim }: Box & { pattern: string; dim?: boolean }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={dim ? "var(--office-floor-dim)" : "var(--office-floor)"} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${pattern})`} />
      <rect x={x} y={y} width={w} height={wallHeight} fill={dim ? "var(--office-wall-dim)" : "var(--office-wall)"} />
      <rect x={x} y={y + wallHeight - 3} width={w} height="3" fill="var(--office-skirting)" />
      <rect x={x} y={y + wallHeight} width={w} height="9" fill="var(--office-shadow)" opacity=".55" />
    </>
  );
}

const windowSize = { w: 86, h: 30 };

function Window({ x, y, seed, dim }: { x: number; y: number; seed: number; dim?: boolean }) {
  const { w, h } = windowSize;
  const houses: { x: number; w: number; h: number; lit: boolean }[] = [];
  let at = x;
  let turn = (seed % 9) + 1;
  while (at < x + w - 5) {
    const width = Math.min(9 + ((turn * 7) % 11), x + w - at);
    houses.push({ x: at, w: width, h: Math.round(h * (0.18 + ((turn * 37) % 46) / 100)), lit: turn % 2 === 1 });
    at += width + 1;
    turn += 3;
  }
  return (
    <>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx="4" fill="var(--office-frame)" />
      <rect x={x} y={y} width={w} height={h} rx="2" fill="var(--office-sky)" />
      {houses.map((house) => (
        <g key={house.x}>
          <rect x={house.x} y={y + h - house.h} width={house.w} height={house.h} fill="var(--office-city)" />
          {house.lit ? (
            <rect x={house.x + 3} y={y + h - house.h + 3} width="2.4" height="2.4" fill="var(--office-city-light)" />
          ) : null}
        </g>
      ))}
      <path d={`M${x + w / 2} ${y}v${h}`} stroke="var(--office-frame)" strokeWidth="2.4" />
      {dim ? null : (
        <path d={`M${x + 4} ${y + 46}h${w - 4}l26 74h-${w - 4}Z`} fill="var(--office-daylight)" />
      )}
    </>
  );
}

function Shelf({ x, y, seed }: { x: number; y: number; seed: number }) {
  const w = 86;
  const h = 40;
  const books: { x: number; y: number; w: number; h: number; color: number }[] = [];
  let count = seed % 7;
  for (const row of [0, 1]) {
    let at = x + 6;
    while (at < x + w - 10) {
      const width = 4 + ((count * 5) % 4);
      const height = 11 * (0.7 + ((count * 31) % 30) / 100);
      if (count % 6 !== 4)
        books.push({ x: at, y: y + (row + 1) * 20 - 2 - height, w: width, h: height, color: (count % 5) + 1 });
      at += width + 1.6;
      count += 1;
    }
  }
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx="3" fill="var(--office-desk-front)" />
      <rect x={x + 3} y={y + 3} width={w - 6} height="15" fill="var(--office-recess)" />
      <rect x={x + 3} y={y + 23} width={w - 6} height="15" fill="var(--office-recess)" />
      {books.map((book, index) => (
        <rect key={index} x={book.x} y={book.y} width={book.w} height={book.h} rx="1" fill={`var(--office-book-${book.color})`} />
      ))}
    </>
  );
}

function Whiteboard({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width="100" height="34" rx="3" fill="var(--office-board)" stroke="var(--office-frame)" strokeWidth="2.4" />
      <path d={`M${x + 9} ${y + 9}h32M${x + 9} ${y + 16}h22`} stroke="var(--tone-working)" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      <rect x={x + 55} y={y + 7} width="14" height="12" rx="2" fill="var(--office-book-4)" />
      <rect x={x + 74} y={y + 7} width="14" height="12" rx="2" fill="var(--office-book-2)" />
      <path d={`M${x + 9} ${y + 26}q12 -9 24 0t24 0`} stroke="var(--office-quiet)" strokeWidth="1.8" />
    </>
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="1" rx="17" ry="5" fill="var(--office-shadow)" />
      <path
        d="M0 -20C-22 -24 -24 -42 -20 -50 -7 -46 0 -34 0 -20ZM0 -20C20 -22 25 -38 22 -47 9 -45 1 -33 0 -20Z"
        fill="var(--office-leaf)"
      />
      <path
        d="M0 -18C-9 -34 -6 -53 2 -62 10 -50 8 -32 0 -18ZM0 -18C-12 -22 -20 -24 -24 -32 -14 -35 -4 -28 0 -18Z"
        fill="var(--office-leaf-bright)"
      />
      <path d="M-12 -21H12L9 0H-9Z" fill="var(--office-pot)" />
      <rect x="-13.5" y="-23" width="27" height="5" rx="2" fill="var(--office-pot-rim)" />
    </g>
  );
}

/** What hangs on a room's wall, from after its name to its right corner. */
function OnTheWall({ box, name, seed, dim }: { box: Box; name: string; seed: number; dim?: boolean }) {
  const kinds = dim ? ["window"] : seed % 2 ? ["window", "board", "window"] : ["shelf", "window", "window"];
  const from = box.x + Math.max(120, Math.min(name.length * 8 + 40, box.w * 0.6));
  const room = box.x + box.w - 22 - from;
  const widths = kinds.map((kind) => (kind === "board" ? 100 : 86));
  let count = 0;
  let used = 0;
  while (count < kinds.length && used + widths[count]! + 18 <= room) {
    used += widths[count]! + 18;
    count += 1;
  }
  const gap = count ? (room - used + 18 * count) / count : 0;
  let x = from;
  return kinds.slice(0, count).map((kind, index) => {
    const at = Math.round(x + gap / 2);
    x += widths[index]! + gap;
    if (kind === "board") return <Whiteboard key={index} x={at} y={box.y + 11} />;
    if (kind === "shelf") return <Shelf key={index} x={at} y={box.y + 8} seed={seed} />;
    return <Window key={index} x={at} y={box.y + 13} seed={seed + index * 3} dim={dim} />;
  });
}

function RoomScene({ box, pattern, dim }: { box: RoomBox; pattern: string; dim?: boolean }) {
  const seed = hashSeed(box.room.id);
  const rug = { x: box.x + 30, y: box.y + 82, w: box.w - 60, h: box.h - 100 };
  return (
    <>
      <Floor {...box} pattern={pattern} dim={dim} />
      {dim ? null : (
        <>
          <rect x={rug.x} y={rug.y} width={rug.w} height={rug.h} rx="16" fill={`var(--office-rug-${(seed % 4) + 1})`} />
          <rect
            x={rug.x + 8}
            y={rug.y + 8}
            width={rug.w - 16}
            height={rug.h - 16}
            rx="11"
            stroke="var(--office-rug-line)"
            strokeWidth="1.5"
          />
        </>
      )}
      <OnTheWall box={box} name={box.room.name} seed={seed} dim={dim} />
      <g opacity={dim ? 0.5 : 1}>
        <Tree x={box.x + 24} y={box.y + box.h - 16} scale={0.75} />
        {box.w > 440 ? <Tree x={box.x + box.w - 24} y={box.y + box.h - 16} scale={0.75} /> : null}
      </g>
    </>
  );
}

const sofaWidth = 486;
const sofaAt = ({ sofa }: LoungeBox) => ({ x: Math.round(sofa.x + (sofa.w - sofaWidth) / 2), y: sofa.y + 94 });
const seams = [1, 2, 3].map((part) => Math.round((part * sofaWidth) / 4));

function LoungeScene({
  lounge,
  pattern,
  ownerName,
}: {
  lounge: LoungeBox;
  pattern: string;
  ownerName?: string;
}) {
  const { sofa, kitchen } = lounge;
  const { x, y } = sofaAt(lounge);
  const middle = sofa.x + sofa.w / 2;
  const counter = { x: Math.round(kitchen.x + (kitchen.w - 270) / 2), y: kitchen.y + 72 };
  const table = tableAt(kitchen);
  return (
    <>
      <Floor {...sofa} pattern={pattern} />
      <Floor {...kitchen} pattern={pattern} />
      <Window x={sofa.x + 130} y={sofa.y + 13} seed={4} />
      <Window x={sofa.x + 246} y={sofa.y + 13} seed={7} />
      {sofa.w > 500 ? <Shelf x={sofa.x + 400} y={sofa.y + 8} seed={3} /> : null}
      <ellipse cx={middle} cy={sofa.y + 220} rx="262" ry="62" fill="var(--office-rug-3)" />
      <ellipse cx={middle} cy={sofa.y + 220} rx="250" ry="55" stroke="var(--office-rug-line)" strokeWidth="1.5" />
      <ellipse cx={middle} cy={y + 74} rx={sofaWidth / 2} ry="9" fill="var(--office-shadow)" />
      <rect x={x + 8} y={y} width={sofaWidth - 16} height="50" rx="14" fill="var(--office-sofa)" />
      <path d={seams.map((seam) => `M${x + seam} ${y + 8}v34`).join("")} stroke="var(--office-sofa-seam)" strokeWidth="1.4" />

      <ellipse cx={counter.x + 138} cy={counter.y + 60} rx="140" ry="9" fill="var(--office-shadow)" />
      <rect x={counter.x} y={kitchen.y + 18} width="126" height="26" rx="3" fill="var(--office-desk-front)" />
      <path d={`M${counter.x + 42} ${kitchen.y + 20}v22M${counter.x + 84} ${kitchen.y + 20}v22`} stroke="var(--office-recess)" strokeWidth="1.6" />
      <rect x={counter.x} y={counter.y} width="210" height="26" rx="5" fill="var(--office-counter)" />
      <path d={`M${counter.x} ${counter.y + 22}h210v32a4 4 0 0 1-4 4h-202a4 4 0 0 1-4-4Z`} fill="var(--office-desk-front)" />
      <path
        d={[52, 104, 156].map((part) => `M${counter.x + part} ${counter.y + 26}v30`).join("")}
        stroke="var(--office-recess)"
        strokeWidth="1.6"
      />
      <rect x={counter.x + 20} y={counter.y - 22} width="34" height="38" rx="5" fill="var(--office-metal)" />
      <rect x={counter.x + 26} y={counter.y - 6} width="22" height="16" rx="2" fill="var(--office-recess)" />
      <circle cx={counter.x + 30} cy={counter.y - 14} r="2" fill="var(--tone-done)" />
      <rect x={counter.x + 33} y={counter.y + 1} width="8" height="8" rx="1.6" fill="var(--office-mug)" />
      <Mug x={counter.x + 82} y={counter.y + 16} />
      <Mug x={counter.x + 102} y={counter.y + 18} />
      <rect x={counter.x + 220} y={counter.y - 38} width="50" height="96" rx="7" fill="var(--office-fridge)" />
      <path d={`M${counter.x + 220} ${counter.y - 4}h50`} stroke="var(--office-recess)" strokeWidth="2" />
      <path
        d={`M${counter.x + 228} ${counter.y - 22}v10M${counter.x + 228} ${counter.y + 4}v16`}
        stroke="var(--office-recess)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x={counter.x + 244} y={counter.y - 26} width="11" height="11" rx="1.5" fill="var(--office-book-4)" />

      <ellipse cx={table.x} cy={table.y + 33} rx="80" ry="14" fill="var(--office-shadow)" />
      <ellipse cx={table.x} cy={table.y + 6} rx="76" ry="25" fill="var(--office-desk-front)" />
      <ellipse cx={table.x} cy={table.y} rx="76" ry="25" fill="var(--office-desk)" />
      <DeskPlant x={table.x} y={table.y + 4} />
      <Mug x={table.x - 44} y={table.y + 4} warm={false} />
      <Mug x={table.x + 40} y={table.y + 4} warm={false} />
      {[-100, 100].map((off) => (
        <g key={off}>
          <ellipse cx={table.x + off} cy={table.y + 22} rx="18" ry="6" fill="var(--office-shadow)" />
          <rect x={table.x + off - 16} y={table.y} width="32" height="22" rx="10" fill="var(--office-chair)" />
          <ellipse cx={table.x + off} cy={table.y + 2} rx="16" ry="8" fill="var(--office-chair-edge)" />
        </g>
      ))}
      <Tree x={sofa.x + 24} y={sofa.y + sofa.h - 18} scale={0.85} />
      {ownerName !== undefined ? (
        <ManagerDesk x={middle} y={sofa.y + 266} ownerName={ownerName} />
      ) : null}
    </>
  );
}

/** The front of the sofa, drawn over whoever sits on it. */
export function SofaFront({ lounge, w, h }: { lounge: LoungeBox; w: number; h: number }) {
  const { x, y } = sofaAt(lounge);
  return (
    <svg className="pointer-events-none absolute top-0 left-0" width={w} height={h} fill="none" aria-hidden="true">
      <rect x={x + 4} y={y + 42} width={sofaWidth - 8} height="30" rx="9" fill="var(--office-sofa-front)" />
      <path d={seams.map((seam) => `M${x + seam} ${y + 44}v14`).join("")} stroke="var(--office-sofa-seam)" strokeWidth="1.4" />
      <rect x={x - 10} y={y + 18} width="24" height="56" rx="11" fill="var(--office-sofa-front)" />
      <rect x={x + sofaWidth - 14} y={y + 18} width="24" height="56" rx="11" fill="var(--office-sofa-front)" />
    </svg>
  );
}

const doorway = 82;

/** The line of a wall with the doorways left out, each at its middle. */
function withDoors(from: number, to: number, doors: readonly number[]): [number, number][] {
  const parts: [number, number][] = [];
  let at = from;
  for (const door of [...doors].sort((a, b) => a - b)) {
    if (door - doorway / 2 > at) parts.push([at, door - doorway / 2]);
    at = door + doorway / 2;
  }
  if (at < to) parts.push([at, to]);
  return parts;
}

function wallsOf(box: BuildingBox, top: number): string {
  const { w, h, rows, corridor, lounge } = box;
  const lines: string[] = [];
  const across = (y: number, doors: number[]) =>
    withDoors(0, w, doors).forEach(([a, b]) => lines.push(`M${a} ${y}H${b}`));
  // The outer walls, open where people come in from outside.
  lines.push(`M0 ${top}H${w}M0 ${top}V${h}M${w} ${top}V${h}`);
  across(h, lounge && !lounge.stacked ? [lounge.door.x] : []);
  rows.forEach((row, index) => {
    const bottom = row[0]!.y + row[0]!.h;
    for (const room of row)
      if (room.hasNext) {
        const x = room.x + room.w;
        withDoors(room.y, bottom, [room.y + room.h * 0.62]).forEach(([a, b]) => lines.push(`M${x} ${a}V${b}`));
      }
    const more = index < rows.length - 1 || corridor || lounge;
    if (more) across(bottom, row.map((room) => Math.round(room.x + room.w / 2)));
  });
  if (corridor && lounge) across(lounge.sofa.y, [Math.round(lounge.sofa.x + lounge.sofa.w / 2)]);
  if (lounge?.stacked) across(lounge.kitchen.y, [lounge.door.x]);
  return lines.join("");
}

export function BuildingScene({
  box,
  top,
  ownerName,
}: {
  box: BuildingBox;
  top: number;
  ownerName?: string;
}) {
  const id = useId().replace(/:/g, "");
  const wood = `office-wood-${id}`;
  const tile = `office-tile-${id}`;
  const dim = box.building.offline;
  return (
    <svg
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      width={box.w}
      height={box.h}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={wood} width="120" height="36" patternUnits="userSpaceOnUse">
          <path d="M0 .5H120M0 18.5H120M30 0V18M92 18V36" stroke="var(--office-plank)" />
        </pattern>
        <pattern id={tile} width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 .5H30M.5 0V30" stroke="var(--office-plank)" />
        </pattern>
      </defs>
      <rect x="-2" y={top + 6} width={box.w + 4} height={box.h - top} rx="10" fill="var(--office-shadow)" opacity=".5" />
      {box.rows.flat().map((room) => (
        <RoomScene key={room.room.id} box={room} pattern={wood} dim={dim} />
      ))}
      {box.corridor ? (
        <>
          <rect {...sized(box.corridor)} fill={dim ? "var(--office-floor-dim)" : "var(--office-floor)"} />
          <rect {...sized(box.corridor)} fill={`url(#${tile})`} />
        </>
      ) : null}
      {box.lounge ? <LoungeScene lounge={box.lounge} pattern={tile} ownerName={ownerName} /> : null}
      <path
        d={wallsOf(box, top)}
        stroke="var(--office-wall-top)"
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

const sized = ({ x, y, w, h }: Box) => ({ x, y, width: w, height: h });
