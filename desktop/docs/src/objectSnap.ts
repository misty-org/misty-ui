// SPDX-License-Identifier: Apache-2.0

export interface SnapTarget {
  at: number;
  id: string;
}

export interface SnapGuide {
  axis: "vertical" | "horizontal";
  at: number;
  id: string;
}

export interface SnapTargets {
  vertical: SnapTarget[];
  horizontal: SnapTarget[];
}

export interface ResizeRulesInput {
  kind?: string | null;
  locksAspect?: boolean;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

export interface ResizeRules {
  lockAspect: boolean;
  fromCentre?: boolean;
  minEdge: number;
}

export interface ResizeStart {
  x: number;
  y: number;
  w: number;
  h: number;
  aspect: number;
}

export interface ResizedBox {
  x: number;
  y: number;
  w: number;
  h: number;
  isCorner: boolean;
  lockedAspect: boolean;
  fromCentre: boolean;
  movesWest: boolean;
  movesNorth: boolean;
  changesWidth: boolean;
  changesHeight: boolean;
}

export interface SnapPageGeometry {
  widthTwip?: number;
  heightTwip?: number;
  marginStartTwip?: number;
  marginEndTwip?: number;
}

export interface SnapBoxInput {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResizeSnap {
  targets: SnapTargets;
  tolerance: number;
}

const RESIZE_FACTORS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0],
];

export function resizeRulesFor(at: ResizeRulesInput, minEdge: number): { lockAspect: boolean; fromCentre: boolean; minEdge: number } {
  return {
    lockAspect: at.locksAspect === true || at.shiftKey === true,
    fromCentre: at.ctrlKey === true || at.metaKey === true,
    minEdge,
  };
}

export function resizeFromDrag(start: ResizeStart, handleKind: number, dx: number, dy: number, rules: ResizeRules): ResizedBox {
  const [fw, fh]: readonly [number, number] = RESIZE_FACTORS[handleKind] ?? [0, 0];
  const min = rules.minEdge;
  const fromCentre = rules.fromCentre === true;
  const reach = fromCentre ? 2 : 1;
  let w = Math.max(min, start.w + reach * fw * dx);
  let h = Math.max(min, start.h + reach * fh * dy);
  const isCorner = fw !== 0 && fh !== 0;
  const lockedAspect = isCorner && rules.lockAspect;
  if (lockedAspect) {
    if (Math.abs(w - start.w) >= Math.abs(h - start.h)) h = Math.max(min, Math.round(w / start.aspect));
    else w = Math.max(min, Math.round(h * start.aspect));
  }
  const x = fromCentre
    ? Math.round(start.x + (start.w - w) / 2)
    : (fw < 0 ? start.x + start.w - w : start.x);
  const y = fromCentre
    ? Math.round(start.y + (start.h - h) / 2)
    : (fh < 0 ? start.y + start.h - h : start.y);
  return {
    x,
    y,
    w,
    h,
    isCorner,
    lockedAspect,
    fromCentre,
    movesWest: fw < 0,
    movesNorth: fh < 0,
    changesWidth: fw !== 0,
    changesHeight: fh !== 0,
  };
}

export function resizeCommitOrigin(
  box: { x: number; y: number },
  start: { x: number; y: number },
  anchored: boolean,
): { x: number; y: number } {
  return anchored === true ? { x: box.x, y: box.y } : { x: start.x, y: start.y };
}

export function pageSnapTargets(page: SnapPageGeometry | null | undefined): SnapTargets {
  const width = Number(page?.widthTwip) || 0;
  const height = Number(page?.heightTwip) || 0;
  const start = Number(page?.marginStartTwip) || 0;
  const end = Number(page?.marginEndTwip) || 0;
  const vertical: SnapTarget[] = [];
  const horizontal: SnapTarget[] = [];
  if (width > 0) {
    vertical.push({ at: start, id: "leftMargin" });
    vertical.push({ at: width / 2, id: "pageCentre" });
    if (width - end > start) vertical.push({ at: width - end, id: "rightMargin" });
  }
  if (height > 0) horizontal.push({ at: height / 2, id: "pageMiddle" });
  return { vertical, horizontal };
}

function referencesOf(origin: number, extent: number): SnapTarget[] {
  return [
    { at: origin, id: "near" },
    { at: origin + extent / 2, id: "centre" },
    { at: origin + extent, id: "far" },
  ];
}

function bestCorrection(
  references: readonly SnapTarget[],
  targets: readonly SnapTarget[],
  tolerance: number,
): { delta: number; target: SnapTarget; reference: string } | null {
  let best: { delta: number; target: SnapTarget; reference: string } | null = null;
  for (const reference of references) {
    for (const target of targets) {
      const delta = target.at - reference.at;
      const distance = Math.abs(delta);
      if (distance > tolerance) continue;
      if (best === null || distance < Math.abs(best.delta)) {
        best = { delta, target, reference: reference.id };
      }
    }
  }
  return best;
}

export function snapBox(
  box: SnapBoxInput,
  targets: Partial<SnapTargets>,
  tolerance: number,
): { x: number; y: number; guides: SnapGuide[] } {
  const guides: SnapGuide[] = [];
  let { x, y } = box;
  const vertical = bestCorrection(referencesOf(box.x, box.w), targets.vertical ?? [], tolerance);
  if (vertical) {
    x = box.x + vertical.delta;
    guides.push({ axis: "vertical", at: vertical.target.at, id: vertical.target.id });
  }
  const horizontal = bestCorrection(referencesOf(box.y, box.h), targets.horizontal ?? [], tolerance);
  if (horizontal) {
    y = box.y + horizontal.delta;
    guides.push({ axis: "horizontal", at: horizontal.target.at, id: horizontal.target.id });
  }
  return { x, y, guides };
}

export function snapResizedBox(
  box: ResizedBox,
  snap: ResizeSnap | null | undefined,
  minEdge: number,
): { box: SnapBoxInput; guides: SnapGuide[] } {
  let { x, y, w, h } = box;
  const guides: SnapGuide[] = [];
  if (!snap || box.lockedAspect || box.fromCentre) return { box: { x, y, w, h }, guides };
  if (box.changesWidth) {
    const moving = box.movesWest ? x : x + w;
    const hit = snapEdge(moving, snap.targets.vertical, "vertical", snap.tolerance);
    if (hit.guide) {
      const pinnedRight = x + w;
      if (box.movesWest) {
        w = Math.max(minEdge, pinnedRight - hit.edge);
        x = pinnedRight - w;
      } else {
        w = Math.max(minEdge, hit.edge - x);
      }
      guides.push(hit.guide);
    }
  }
  if (box.changesHeight) {
    const moving = box.movesNorth ? y : y + h;
    const hit = snapEdge(moving, snap.targets.horizontal, "horizontal", snap.tolerance);
    if (hit.guide) {
      const pinnedBottom = y + h;
      if (box.movesNorth) {
        h = Math.max(minEdge, pinnedBottom - hit.edge);
        y = pinnedBottom - h;
      } else {
        h = Math.max(minEdge, hit.edge - y);
      }
      guides.push(hit.guide);
    }
  }
  return { box: { x, y, w, h }, guides };
}

export function snapEdge(
  edge: number,
  targets: readonly SnapTarget[] | null | undefined,
  axis: "vertical" | "horizontal",
  tolerance: number,
): { edge: number; guide: SnapGuide | null } {
  const best = bestCorrection([{ at: edge, id: "edge" }], targets ?? [], tolerance);
  if (!best) return { edge, guide: null };
  return {
    edge: edge + best.delta,
    guide: { axis, at: best.target.at, id: best.target.id },
  };
}
