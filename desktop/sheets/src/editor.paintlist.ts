// SPDX-License-Identifier: Apache-2.0

import { fontStack } from "./editor.paint";

export interface DisplayPoint {
  x: number;
  y: number;
}

export interface DisplayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PolylineItem {
  points?: DisplayPoint[];
  color?: string;
  width: number;
}

export interface PolygonItem {
  points?: DisplayPoint[];
  fill?: string;
}

export interface WedgeItem {
  center: DisplayPoint;
  radius: number;
  innerRadius: number;
  from: number;
  sweep: number;
  fill?: string;
}

export interface TextItem {
  content?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  fontPt: number;
  fontName?: string;
  rect: DisplayRect;
  align?: string;
}

export interface DisplayList {
  items?: unknown[];
}

interface PaintUnits {
  geo: number;
  pt: number;
}

export function paintList(
  ctx: CanvasRenderingContext2D,
  list: DisplayList | null | undefined,
  dpi = 96,
): void {
  if (!list || !Array.isArray(list.items)) return;
  const u: PaintUnits = { geo: dpi / 1440, pt: dpi / 72 };
  for (const item of list.items) paintItem(ctx, item, u);
}

function paintItem(ctx: CanvasRenderingContext2D, item: unknown, u: PaintUnits): void {
  if (!item || typeof item !== "object") return;
  const rec = item as Record<string, unknown>;
  const kind = Object.keys(rec)[0];
  if (!kind) return;
  const v = rec[kind];
  if (!v || typeof v !== "object") return;
  switch (kind) {
    case "polyline":
      return polyline(ctx, v as PolylineItem, u);
    case "polygon":
      return polygon(ctx, v as PolygonItem, u);
    case "wedge":
      return wedge(ctx, v as WedgeItem, u);
    case "text":
      return text(ctx, v as TextItem, u);
    default:
      return undefined;
  }
}

function polyline(ctx: CanvasRenderingContext2D, v: PolylineItem, u: PaintUnits): void {
  if (!v.points || v.points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = css(v.color);
  ctx.lineWidth = Math.max(1, v.width * u.geo);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  v.points.forEach((p, i) =>
    i ? ctx.lineTo(p.x * u.geo, p.y * u.geo) : ctx.moveTo(p.x * u.geo, p.y * u.geo),
  );
  ctx.stroke();
  ctx.restore();
}

function polygon(ctx: CanvasRenderingContext2D, v: PolygonItem, u: PaintUnits): void {
  if (!v.points || v.points.length < 3) return;
  ctx.save();
  ctx.fillStyle = css(v.fill);
  ctx.beginPath();
  v.points.forEach((p, i) =>
    i ? ctx.lineTo(p.x * u.geo, p.y * u.geo) : ctx.moveTo(p.x * u.geo, p.y * u.geo),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wedge(ctx: CanvasRenderingContext2D, v: WedgeItem, u: PaintUnits): void {
  const r = v.radius * u.geo;
  if (!(r > 0)) return;
  const inner = v.innerRadius > 0 ? v.innerRadius * u.geo : 0;
  const from = v.from;
  const to = v.from + v.sweep;
  ctx.save();
  ctx.fillStyle = css(v.fill);
  ctx.beginPath();
  if (inner > 0) {
    ctx.arc(v.center.x * u.geo, v.center.y * u.geo, r, from, to);
    ctx.arc(v.center.x * u.geo, v.center.y * u.geo, inner, to, from, true);
  } else {
    ctx.moveTo(v.center.x * u.geo, v.center.y * u.geo);
    ctx.arc(v.center.x * u.geo, v.center.y * u.geo, r, from, to);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, v: TextItem, u: PaintUnits): void {
  if (!v.content) return;
  ctx.save();
  ctx.fillStyle = css(v.color);
  const weight = v.bold ? "600 " : "";
  const style = v.italic ? "italic " : "";
  ctx.font = `${style}${weight}${(v.fontPt * u.pt).toFixed(2)}px ${fontStack(v.fontName)}`;
  ctx.textBaseline = "middle";
  const r = { x: v.rect.x * u.geo, y: v.rect.y * u.geo, w: v.rect.w * u.geo, h: v.rect.h * u.geo };
  const y = r.y + r.h / 2;
  if (v.align === "center") {
    ctx.textAlign = "center";
    ctx.fillText(v.content, r.x + r.w / 2, y);
  } else if (v.align === "right") {
    ctx.textAlign = "right";
    ctx.fillText(v.content, r.x + r.w, y);
  } else {
    ctx.textAlign = "left";
    ctx.fillText(v.content, r.x, y);
  }
  ctx.restore();
}

function css(hex: string | undefined): string {
  if (!hex) return "#000";
  return hex.startsWith("#") ? hex : `#${hex}`;
}
