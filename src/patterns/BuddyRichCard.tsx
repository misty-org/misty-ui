import { Copy, GripHorizontal, MessageSquare, PencilRuler, X } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Badge } from "../display/Badge";

export interface BuddyRichCardProps {
  kind: "diagram" | "image" | "scene3d";
  title: string;
  caption?: string;
  /** Drag handle callback wired to native window dragging (`startDragging`). */
  onDragHandleMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Diagram-only sketch/clean toggle. */
  sketch?: boolean;
  onToggleSketch?: () => void;
  /** Copy payload action (mermaid source / image). */
  onCopy?: () => void;
  copied?: boolean;
  /** 3D-only explode slider control. */
  explodeEnabled?: boolean;
  explodeValue?: number;
  onExplodeChange?: (value: number) => void;
  /** 3D-only selected part click-to-ask bar. */
  selectedPart?: { id: string; label: string; description?: string } | null;
  onAskPart?: (part: { id: string; label: string; description?: string }) => void;
  /** Custom display name for Buddy. Defaults to "Buddy". */
  buddyName?: string;
  /** Close & destroy window so idle RAM stays near zero. */
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

const KIND_BADGE: Record<BuddyRichCardProps["kind"], { label: string; tone: "blue" | "teal" | "violet" }> = {
  diagram: { label: "Diagram", tone: "violet" },
  image: { label: "Image", tone: "teal" },
  scene3d: { label: "3D Model", tone: "blue" },
};

/**
 * Floating draggable interactive card chrome for Buddy's lazy-loaded rich renderables
 * (Mermaid/Excalidraw diagrams, rendered raster images, and interactive Three.js 3D models).
 */
export function BuddyRichCard({
  kind,
  title,
  caption,
  onDragHandleMouseDown,
  sketch,
  onToggleSketch,
  onCopy,
  copied,
  explodeEnabled,
  explodeValue = 0,
  onExplodeChange,
  selectedPart,
  onAskPart,
  buddyName = "Buddy",
  onClose,
  children,
  className,
}: BuddyRichCardProps) {
  const badge = KIND_BADGE[kind];
  const displayName = buddyName.trim() || "Buddy";

  return (
    <div
      data-slot="buddy-rich-card"
      data-kind={kind}
      className={cn(
        "flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-hairline bg-charcoal-workspace/95 text-cream-bright shadow-2xl backdrop-blur-xl",
        className,
      )}
    >
      {/* Draggable header bar */}
      <div
        onMouseDown={onDragHandleMouseDown}
        className="flex shrink-0 cursor-grab items-center justify-between gap-2 border-b border-hairline/80 px-3 py-2 active:cursor-grabbing select-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-muted" />
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <span className="truncate text-meta font-medium text-cream-bright">{title}</span>
        </div>

        <div
          className="flex shrink-0 items-center gap-1"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {kind === "diagram" && onToggleSketch ? (
            <IconButton
              type="button"
              label={sketch ? "Clean diagram" : "Sketch style"}
              aria-pressed={sketch}
              onClick={onToggleSketch}
            >
              <PencilRuler className="h-3.5 w-3.5" />
            </IconButton>
          ) : null}
          {onCopy ? (
            <IconButton
              type="button"
              label={copied ? "Copied" : "Copy"}
              onClick={onCopy}
            >
              <Copy className="h-3.5 w-3.5" />
            </IconButton>
          ) : null}
          <IconButton type="button" label="Close card" onClick={onClose}>
            <X className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {/* Main interactive viewport */}
      <div className="relative min-h-0 flex-1 overflow-auto bg-canvas/40">
        {children}
      </div>

      {/* 3D Explode slider + Click-to-ask part footer */}
      {kind === "scene3d" && (explodeEnabled || selectedPart) ? (
        <div className="flex shrink-0 flex-col gap-2 border-t border-hairline/80 px-3 py-2">
          {explodeEnabled && onExplodeChange ? (
            <label className="flex items-center gap-2 text-caption text-muted">
              <span>Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explodeValue}
                onChange={(e) => onExplodeChange(Number(e.target.value))}
                className="flex-1 accent-tone-blue"
              />
              <span className="w-8 text-right font-mono">{Math.round(explodeValue * 100)}%</span>
            </label>
          ) : null}

          {selectedPart && onAskPart ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-tone-blue/35 bg-tone-blue/10 px-2.5 py-1.5">
              <div className="min-w-0">
                <div className="truncate text-caption font-semibold text-cream-bright">
                  {selectedPart.label}
                </div>
                {selectedPart.description ? (
                  <div className="truncate text-caption text-muted">
                    {selectedPart.description}
                  </div>
                ) : null}
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onAskPart(selectedPart)}
              >
                <MessageSquare className="mr-1 h-3 w-3" />
                Ask {displayName}
              </Button>
            </div>
          ) : null}
        </div>
      ) : caption ? (
        <div className="shrink-0 border-t border-hairline/80 px-3 py-1.5 text-caption text-muted">
          {caption}
        </div>
      ) : null}
    </div>
  );
}
