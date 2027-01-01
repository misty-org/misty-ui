// SPDX-License-Identifier: Apache-2.0

export interface RotatePoint {
  x: number;
  y: number;
}

export interface RotateBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const CARDINAL_SNAP_DEGREES = 0.07 * (180 / Math.PI);

export const SHIFT_SNAP_DEGREES = 15;

export const ROTATE_HANDLE_REACH = 24;

export const ROTATE_GRIP_REACH = ROTATE_HANDLE_REACH + 20;

export const ROTATE_HANDLE_KIND = 8;

export function normaliseDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

export function pointerAngle(centre: RotatePoint, pointer: RotatePoint): number {
  const bearing = Math.atan2(pointer.y - centre.y, pointer.x - centre.x) * (180 / Math.PI);
  return normaliseDegrees(bearing + 90);
}

export function snapRotation(degrees: number, shiftKey: boolean): number {
  let angle = normaliseDegrees(degrees);
  for (const cardinal of [0, 90, 180, 270, 360]) {
    if (Math.abs(angle - cardinal) < CARDINAL_SNAP_DEGREES) {
      angle = cardinal % 360;
      break;
    }
  }
  if (shiftKey === true) {
    angle = normaliseDegrees(Math.round(angle / SHIFT_SNAP_DEGREES) * SHIFT_SNAP_DEGREES);
  }
  return angle;
}

export function rotatePoint(point: RotatePoint, centre: RotatePoint, degrees: number): RotatePoint {
  if (!degrees) return { x: point.x, y: point.y };
  const radians = degrees * (Math.PI / 180);
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  const [dx, dy] = [point.x - centre.x, point.y - centre.y];
  return {
    x: centre.x + dx * cos - dy * sin,
    y: centre.y + dx * sin + dy * cos,
  };
}

export function boxCentre(box: RotateBox): RotatePoint {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export function dragInObjectSpace(dx: number, dy: number, degrees: number): { dx: number; dy: number } {
  const turned = rotatePoint({ x: dx, y: dy }, { x: 0, y: 0 }, -degrees);
  return { dx: turned.x, dy: turned.y };
}

const PINNED_CORNER: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
];

export function rotatedResizePlacement(
  box: RotateBox,
  start: RotateBox,
  handleKind: number,
  degrees: number,
  fromCentre = false,
): RotateBox {
  const pin: readonly [number, number] | undefined = PINNED_CORNER[handleKind];
  if (!degrees || !pin || fromCentre === true) return { ...box };
  const startCentre = boxCentre(start);
  const anchored = rotatePoint(
    {
      x: startCentre.x + (pin[0] * start.w) / 2,
      y: startCentre.y + (pin[1] * start.h) / 2,
    },
    startCentre,
    degrees,
  );
  const naiveCentre = boxCentre(box);
  const drifted = rotatePoint(
    {
      x: naiveCentre.x + (pin[0] * box.w) / 2,
      y: naiveCentre.y + (pin[1] * box.h) / 2,
    },
    naiveCentre,
    degrees,
  );
  return {
    x: Math.round(box.x + anchored.x - drifted.x),
    y: Math.round(box.y + anchored.y - drifted.y),
    w: box.w,
    h: box.h,
  };
}

export function rotatedBounds(box: RotateBox, degrees: number): RotateBox {
  if (!degrees) return { ...box };
  const centre = boxCentre(box);
  const corners = [
    { x: box.x, y: box.y },
    { x: box.x + box.w, y: box.y },
    { x: box.x + box.w, y: box.y + box.h },
    { x: box.x, y: box.y + box.h },
  ].map((corner) => rotatePoint(corner, centre, degrees));
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top };
}
