// Adapted from T3 Code apps/web/src/components/chat/ImageAnnotationOverlay.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc. See NOTICE.
import {
  addStrokePoint,
  openStrokePath,
  startStroke,
  strokeBounds,
  type StrokeGeometry,
} from "./annotation_stroke";
import {
  arrowPath,
  flattenAnnotatedImage,
  labelOutlineWidth,
  positionLabel,
  type ImageAnnotationTarget,
  type LabelDraft,
  type Mark,
  type TextLabel,
} from "./annotation_marks";
import {
  AnnotationTools,
  TOOL_SHORTCUTS,
  type Swatch,
  type AnnotationTool,
} from "./AnnotationTools";
import {
  use,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import { cn } from "../../class_names";
import { ZoomableImageNaturalSize } from "./ZoomableImage";
export interface AnnotationHandle {
  key(event: KeyboardEvent): void;
  dismissLabel(): boolean;
}
export interface ImageAnnotationStatus {
  dirty: boolean;
  saving: boolean;
}
interface ActiveStroke {
  readonly kind: "draw" | "arrow";
  readonly pointerId: number;
  readonly color: string;
  readonly width: number;
  readonly geometry: StrokeGeometry;
  readonly closedPaths: string[];
  readonly group: SVGGElement;
  path: SVGPathElement;
}

const SVG_NS = "http://www.w3.org/2000/svg";
// The browser panel's Draw tool paints 4 CSS pixels wide in its theme's primary color.
const STROKE_SCREEN_WIDTH = 4;
const LABEL_SCREEN_SIZE = 20;
const LABEL_FONT_FAMILY = "system-ui, sans-serif";
const LABEL_FONT_WEIGHT = 600;

function resolveColor(color: Swatch) {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--tone-group-" + color.toLowerCase())
      .trim() || "CanvasText"
  );
}
function labelColors(color: Swatch) {
  const ink = resolveColor(color);
  return { color: ink, outline: color === "Ink" ? "Canvas" : "CanvasText" };
}
function ImageTextLabel({ label }: { readonly label: TextLabel }) {
  return (
    <text
      x={label.x}
      y={label.y}
      fill={label.color}
      stroke={label.outline}
      strokeWidth={labelOutlineWidth(label.size)}
      fontFamily={LABEL_FONT_FAMILY}
      fontWeight={LABEL_FONT_WEIGHT}
      fontSize={label.size}
      direction="ltr"
      className="whitespace-pre [paint-order:stroke]"
    >
      {label.text}
    </text>
  );
}

export function ImageAnnotationOverlay({
  target,
  onStatusChange,
  onExit,
  onSaved,
  toolbar,
  ref,
}: {
  target: ImageAnnotationTarget;
  onStatusChange(value: ImageAnnotationStatus): void;
  onExit(): void;
  onSaved(): void;
  toolbar: HTMLElement;
  ref: Ref<AnnotationHandle>;
}) {
  const naturalSize = use(ZoomableImageNaturalSize);
  const [tool, setTool] = useState<AnnotationTool>("draw");
  const [color, setColor] = useState<Swatch>("Red");
  const [marks, setMarks] = useState<ReadonlyArray<Mark>>([]);
  const [history, setHistory] = useState<ReadonlyArray<ReadonlyArray<Mark>>>(
    [],
  );
  const [labelDraft, setLabelDraft] = useState<LabelDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const liveLayerRef = useRef<SVGGElement>(null);
  const activeStrokeRef = useRef<ActiveStroke | null>(null);
  const nextMarkIdRef = useRef(0);
  const labelInputRef = useRef<HTMLInputElement | null>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);

  const attachLabelInput = (input: HTMLInputElement | null) => {
    labelInputRef.current = input;
    input?.focus({ preventScroll: true });
  };

  const showMarks = (next: ReadonlyArray<Mark>) => {
    setMarks(next);
    onStatusChange({
      dirty: next.length > 0 || activeStrokeRef.current !== null,
      saving,
    });
  };

  const commit = (next: ReadonlyArray<Mark>) => {
    setHistory((current) => [...current.slice(-99), marks]);
    showMarks(next);
  };

  const finishLabel = () => {
    if (!labelDraft) return marks;
    setLabelDraft(null);
    if (!labelDraft.mark) return marks;
    nextMarkIdRef.current += 1;
    const next = [...marks, labelDraft.mark];
    commit(next);
    return next;
  };

  const cancelLabel = () => {
    setLabelDraft(null);
    onStatusChange({ dirty: marks.length > 0, saving });
  };

  const selectTool = (next: AnnotationTool) => {
    finishLabel();
    setTool(next);
  };

  const undo = () => {
    if (labelDraft) {
      cancelLabel();
      return;
    }
    const previous = history.at(-1);
    if (!previous || saving) return;
    setHistory(history.slice(0, -1));
    showMarks(previous);
  };

  const done = async () => {
    if (saving || activeStrokeRef.current) return;
    const next = finishLabel();
    if (next.length === 0) {
      onExit();
      return;
    }
    setSaving(true);
    setFailure("");
    onStatusChange({ dirty: true, saving: true });

    try {
      const file = await flattenAnnotatedImage(target, next, naturalSize);
      await target.save(file);
      onSaved();
    } catch (error) {
      setSaving(false);
      setFailure(error instanceof Error ? error.message : String(error));
      onStatusChange({ dirty: true, saving: false });
    }
  };
  useEffect(() => {
    doneButtonRef.current?.focus({ preventScroll: true });
  }, []);
  useImperativeHandle(ref, () => ({
    dismissLabel() {
      if (!labelDraft) return false;
      cancelLabel();
      doneButtonRef.current?.focus({ preventScroll: true });
      return true;
    },
    key(event) {
      if (
        event.defaultPrevented ||
        saving ||
        event.nativeEvent.isComposing ||
        event.keyCode === 229 ||
        event.target instanceof HTMLInputElement
      )
        return;
      const key = event.key.toLowerCase();
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        key === "z"
      ) {
        event.preventDefault();
        undo();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      if (Object.hasOwn(TOOL_SHORTCUTS, key)) {
        event.preventDefault();
        selectTool(TOOL_SHORTCUTS[key as keyof typeof TOOL_SHORTCUTS]);
      }
    },
  }));
  const toViewPoint = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = naturalSize.width / rect.width;
    return {
      x: Math.round((event.clientX - rect.left) * scale * 10) / 10,
      y: Math.round((event.clientY - rect.top) * scale * 10) / 10,
      scale,
    };
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || saving || activeStrokeRef.current) return;
    doneButtonRef.current?.focus({ preventScroll: true });
    event.preventDefault();
    const { x, y, scale } = toViewPoint(event);
    if (tool === "erase") {
      const arrowId =
        event.target instanceof SVGPathElement
          ? event.target.dataset.arrow
          : undefined;
      const index = marks.findLastIndex((mark) => {
        if (mark.kind === "arrow") return arrowId === String(mark.id);
        if (arrowId !== undefined) return false;
        const { bounds } = mark;
        return (
          x >= bounds.x &&
          x <= bounds.x + bounds.width &&
          y >= bounds.y &&
          y <= bounds.y + bounds.height
        );
      });
      if (index >= 0)
        commit(marks.filter((_, candidate) => candidate !== index));
      return;
    }
    if (tool === "text") {
      finishLabel();
      setLabelDraft({
        anchor: { x, y },
        ...labelColors(color),
        size: LABEL_SCREEN_SIZE * scale,
        input: "",
        mark: null,
      });
      labelInputRef.current?.focus({ preventScroll: true });
      return;
    }
    const layer = liveLayerRef.current;
    if (!layer) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const strokeColor = resolveColor(color);
    const width = STROKE_SCREEN_WIDTH * scale;
    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("stroke", strokeColor);
    group.setAttribute("stroke-width", String(width));
    const path = group.appendChild(document.createElementNS(SVG_NS, "path"));
    layer.appendChild(group);
    activeStrokeRef.current = {
      kind: tool,
      pointerId: event.pointerId,
      color: strokeColor,
      width,
      geometry: startStroke({ x, y }),
      closedPaths: [],
      group,
      path,
    };
    onStatusChange({ dirty: true, saving });
  };

  // Strokes paint straight into the SVG on pointer input, so drawing never re-renders React.
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const active = activeStrokeRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const { x, y } = toViewPoint(event);
    if (active.kind === "arrow") {
      const path = arrowPath(
        active.geometry.points[0]!,
        { x, y },
        active.width,
        naturalSize,
      );
      active.path.setAttribute("d", path ?? "");
      return;
    }
    const closedPath = addStrokePoint(active.geometry, { x, y });
    if (closedPath) {
      active.path.setAttribute("d", closedPath);
      active.closedPaths.push(closedPath);
      active.path = active.group.appendChild(
        document.createElementNS(SVG_NS, "path"),
      );
    }
    active.path.setAttribute("d", openStrokePath(active.geometry));
  };

  const finishStroke = (event: PointerEvent<SVGSVGElement>) => {
    const active = activeStrokeRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    activeStrokeRef.current = null;
    active.group.remove();
    const path =
      active.kind === "arrow"
        ? event.type === "pointerup" &&
          arrowPath(
            active.geometry.points[0]!,
            toViewPoint(event),
            active.width,
            naturalSize,
          )
        : active.geometry.points.length >= 2 &&
          [...active.closedPaths, openStrokePath(active.geometry)].join(" ");
    if (!path) {
      onStatusChange({ dirty: marks.length > 0, saving });
      return;
    }
    nextMarkIdRef.current += 1;
    commit([
      ...marks,
      {
        ...(active.kind === "arrow"
          ? { kind: "arrow" }
          : {
              kind: "draw",
              bounds: strokeBounds(active.geometry, active.width),
            }),
        id: nextMarkIdRef.current,
        color: active.color,
        width: active.width,
        path,
      },
    ]);
  };

  return (
    <>
      <svg
        viewBox={`0 0 ${naturalSize.width} ${naturalSize.height}`}
        preserveAspectRatio="none"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label={"Draw on " + target.name}
        role="img"
        className={cn(
          "absolute inset-0 size-full touch-none",
          tool === "draw" || tool === "arrow"
            ? "cursor-crosshair"
            : tool === "text"
              ? "cursor-text"
              : "cursor-pointer",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) finishStroke(event);
        }}
      >
        {marks.map((mark) =>
          mark.kind === "text" ? (
            <ImageTextLabel key={mark.id} label={mark} />
          ) : (
            <path
              key={mark.id}
              data-arrow={mark.kind === "arrow" ? mark.id : undefined}
              d={mark.path}
              stroke={mark.color}
              strokeWidth={mark.width}
            />
          ),
        )}
        {labelDraft?.mark && <ImageTextLabel label={labelDraft.mark} />}
        <g ref={liveLayerRef} />
      </svg>

      {createPortal(
        <div className="flex w-full flex-col items-center gap-1">
          {failure && (
            <Text wrap role="alert" size="meta" tone="failed">
              {failure}
            </Text>
          )}
          {labelDraft && (
            <div className="w-full max-w-sm">
              <Input
                ref={attachLabelInput}
                maxLength={240}
                disabled={saving}
                aria-label="Text label"
                placeholder="Text label"
                value={labelDraft.input}
                onChange={(event) => {
                  const input = event.target.value;
                  const mark = positionLabel(
                    labelDraft,
                    input,
                    naturalSize,
                    nextMarkIdRef.current + 1,
                  );
                  setLabelDraft({ ...labelDraft, input, mark });
                  if (Boolean(mark) !== Boolean(labelDraft.mark))
                    onStatusChange({
                      dirty: mark !== null || marks.length > 0,
                      saving,
                    });
                }}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (
                    event.nativeEvent.isComposing ||
                    event.keyCode === 229 ||
                    event.key !== "Enter"
                  )
                    return;
                  event.preventDefault();
                  finishLabel();
                  doneButtonRef.current?.focus({ preventScroll: true });
                }}
              />
            </div>
          )}
          <AnnotationTools
            tool={tool}
            selectTool={selectTool}
            saving={saving}
            undo={undo}
            canUndo={history.length > 0 || !!labelDraft}
            color={color}
            onExit={onExit}
            done={done}
            doneButtonRef={doneButtonRef}
            onColor={(swatch) => {
              setColor(swatch);
              if (tool === "erase") setTool("draw");
              setLabelDraft((current) => {
                if (!current) return null;
                const colors = labelColors(swatch);
                return {
                  ...current,
                  ...colors,
                  mark: current.mark ? { ...current.mark, ...colors } : null,
                };
              });
            }}
          />
        </div>,
        toolbar,
      )}
    </>
  );
}
