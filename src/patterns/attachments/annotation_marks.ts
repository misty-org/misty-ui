// Adapted from T3 Code apps/web/src/components/chat/ImageAnnotationOverlay.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc. See NOTICE.
import type {
  PreviewAnnotationPoint,
  PreviewAnnotationRect,
} from "./annotation_stroke";
export interface ImageAnnotationTarget {
  name: string;
  src: string;
  mimeType: string;
  save(file: File): Promise<void>;
}

type DrawnStroke = {
  readonly id: number;
  readonly color: string;
  readonly width: number;
  readonly path: string;
} & (
  | { readonly kind: "draw"; readonly bounds: PreviewAnnotationRect }
  | { readonly kind: "arrow" }
);

export interface TextLabel extends PreviewAnnotationPoint {
  readonly kind: "text";
  readonly id: number;
  readonly color: string;
  readonly outline: string;
  readonly size: number;
  readonly text: string;
  readonly bounds: PreviewAnnotationRect;
}

export type Mark = DrawnStroke | TextLabel;

export interface LabelDraft {
  readonly anchor: PreviewAnnotationPoint;
  readonly size: number;
  readonly color: string;
  readonly outline: string;
  readonly input: string;
  readonly mark: TextLabel | null;
}

const LABEL_FONT_FAMILY = "system-ui, sans-serif";
const LABEL_FONT_WEIGHT = 600;

function annotatedFileName(name: string, mimeType: string): string {
  if (mimeType !== "image/png") return name;
  const dot = name.lastIndexOf(".");
  return `${dot > 0 ? name.slice(0, dot) : name}.png`;
}

export function arrowPath(
  from: PreviewAnnotationPoint,
  to: PreviewAnnotationPoint,
  width: number,
  image: { width: number; height: number },
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const fraction = Math.min(
    1,
    dx === 0 ? 1 : ((dx > 0 ? image.width : 0) - from.x) / dx,
    dy === 0 ? 1 : ((dy > 0 ? image.height : 0) - from.y) / dy,
  );
  const length = Math.hypot(dx, dy) * fraction;
  if (length < width) return null;
  const tip = { x: from.x + dx * fraction, y: from.y + dy * fraction };
  const angle = Math.atan2(dy, dx);
  const head = Math.min(width * 4.5, length * 0.65);
  const headPoint = (angle: number) => ({
    x: tip.x - head * Math.cos(angle),
    y: tip.y - head * Math.sin(angle),
  });
  const left = headPoint(angle - Math.PI / 7);
  const right = headPoint(angle + Math.PI / 7);
  return `M ${from.x} ${from.y} L ${tip.x} ${tip.y} M ${left.x} ${left.y} L ${tip.x} ${tip.y} L ${right.x} ${right.y}`;
}

function labelFont(size: number) {
  return `${LABEL_FONT_WEIGHT} ${size}px ${LABEL_FONT_FAMILY}`;
}

export function labelOutlineWidth(size: number) {
  return size / 7;
}

export function positionLabel(
  draft: LabelDraft,
  input: string,
  image: { width: number; height: number },
  id: number,
): TextLabel | null {
  const text = input.trim();
  if (!text) return null;
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return null;
  context.font = labelFont(draft.size);
  context.direction = "ltr";
  context.textAlign = "left";
  const unscaled = context.measureText(text);
  const width =
    unscaled.actualBoundingBoxLeft + unscaled.actualBoundingBoxRight;
  const height =
    unscaled.actualBoundingBoxAscent + unscaled.actualBoundingBoxDescent;
  const padding = labelOutlineWidth(draft.size) + 2;
  const scale = Math.min(
    1,
    image.width / (width + padding),
    image.height / (height + padding),
  );
  const size = draft.size * scale;
  context.font = labelFont(size);
  const metrics = context.measureText(text);
  const pad = labelOutlineWidth(size) / 2;
  const left = metrics.actualBoundingBoxLeft + pad;
  const right = metrics.actualBoundingBoxRight + pad;
  const top = metrics.actualBoundingBoxAscent + pad;
  const bottom = metrics.actualBoundingBoxDescent + pad;
  const x = Math.max(left, Math.min(draft.anchor.x, image.width - right));
  const y = Math.max(
    top,
    Math.min(draft.anchor.y + top, image.height - bottom),
  );
  return {
    kind: "text",
    id,
    x,
    y,
    text,
    size,
    color: draft.color,
    outline: draft.outline,
    bounds: {
      x: x - left,
      y: y - top,
      width: left + right,
      height: top + bottom,
    },
  };
}

// A draft keeps its local original as a blob URL. Use its full resolution
// here, then let the existing host prepare a fresh model rendition on save.
export async function flattenAnnotatedImage(
  target: ImageAnnotationTarget,
  marks: readonly Mark[],
  viewSize: { width: number; height: number },
): Promise<File> {
  if (!target.src.startsWith("blob:") || !viewSize.width || !viewSize.height) {
    throw new Error("Reattach this image before drawing on it.");
  }
  const bitmap = new Image();
  bitmap.src = target.src;
  await bitmap.decode();
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.naturalWidth;
  canvas.height = bitmap.naturalHeight;
  try {
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("This image is too large to edit on this device.");
    context.drawImage(bitmap, 0, 0);
    context.scale(
      bitmap.naturalWidth / viewSize.width,
      bitmap.naturalHeight / viewSize.height,
    );
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const mark of marks) {
      if (mark.kind === "text") {
        context.font = labelFont(mark.size);
        context.direction = "ltr";
        context.textAlign = "left";
        context.lineWidth = labelOutlineWidth(mark.size);
        context.strokeStyle = mark.outline;
        context.fillStyle = mark.color;
        context.strokeText(mark.text, mark.x, mark.y);
        context.fillText(mark.text, mark.x, mark.y);
      } else {
        context.strokeStyle = mark.color;
        context.lineWidth = mark.width;
        context.stroke(new Path2D(mark.path));
      }
    }

    const type =
      target.mimeType === "image/jpeg" || target.mimeType === "image/webp"
        ? target.mimeType
        : "image/png";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.92),
    );
    if (!blob)
      throw new Error("This image could not be saved. Try a smaller image.");
    // WebKit can fall back to PNG if its canvas lacks a WebP encoder.
    return new File([blob], annotatedFileName(target.name, blob.type), {
      type: blob.type,
    });
  } finally {
    canvas.width = canvas.height = 0;
  }
}
