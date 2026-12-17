// Adapted from Orca's floating-terminal-panel-bounds.ts. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export const DEFAULT_PANEL_WIDTH = 920;
export const DEFAULT_PANEL_HEIGHT = 560;
export const MIN_PANEL_WIDTH = 420;
export const MIN_PANEL_HEIGHT = 280;
export const MAXIMIZED_MARGIN = 12;
export const MAXIMIZED_BOTTOM_GAP = 36;
export const TITLEBAR_SAFE_TOP = 36;
const DEFAULT_RIGHT_GAP = 24;
const DEFAULT_BOTTOM_GAP = 84;
const PANEL_EDGE_MARGIN = 8;

export type FloatingTerminalPanelBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type FloatingTerminalPanelAnchorX = "left" | "right";
export type FloatingTerminalPanelAnchorY = "top" | "bottom";

export type FloatingTerminalAnchoredPanelBounds = {
  anchorX: FloatingTerminalPanelAnchorX;
  anchorY: FloatingTerminalPanelAnchorY;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
};

export interface FloatingTerminalLayout {
  bounds?: FloatingTerminalAnchoredPanelBounds;
  maximized: boolean;
}

function getViewport(): { width: number; height: number } {
  return {
    width: typeof window === "undefined" ? 1200 : window.innerWidth,
    height: typeof window === "undefined" ? 800 : window.innerHeight,
  };
}

function isFiniteCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isAnchorX(value: unknown): value is FloatingTerminalPanelAnchorX {
  return value === "left" || value === "right";
}

function isAnchorY(value: unknown): value is FloatingTerminalPanelAnchorY {
  return value === "top" || value === "bottom";
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(min, value), max);
}

export function getDefaultFloatingTerminalBounds(): FloatingTerminalPanelBounds {
  const viewport = getViewport();
  // Leave the renderer titlebar and native window controls unobstructed.
  const safeTop = TITLEBAR_SAFE_TOP;
  const width = Math.min(
    DEFAULT_PANEL_WIDTH,
    Math.max(MIN_PANEL_WIDTH, viewport.width - 48),
  );
  const height = Math.min(
    DEFAULT_PANEL_HEIGHT,
    Math.max(MIN_PANEL_HEIGHT, viewport.height - 96),
  );
  return clampFloatingTerminalBounds({
    left: Math.max(16, viewport.width - width - DEFAULT_RIGHT_GAP),
    top: Math.max(safeTop, viewport.height - height - DEFAULT_BOTTOM_GAP),
    width,
    height,
  });
}

export function clampFloatingTerminalBounds(
  bounds: FloatingTerminalPanelBounds,
): FloatingTerminalPanelBounds {
  const viewport = getViewport();
  const safeTop = TITLEBAR_SAFE_TOP;
  // Misty allows narrow windows. The right controls must always be reachable.
  const width = Math.max(
    1,
    Math.min(
      Math.max(MIN_PANEL_WIDTH, bounds.width),
      viewport.width - PANEL_EDGE_MARGIN * 2,
    ),
  );
  const height = Math.max(
    1,
    Math.min(
      Math.max(MIN_PANEL_HEIGHT, bounds.height),
      viewport.height - safeTop - PANEL_EDGE_MARGIN,
    ),
  );
  const maxLeft = Math.max(
    PANEL_EDGE_MARGIN,
    viewport.width - width - PANEL_EDGE_MARGIN,
  );
  const maxTop = Math.max(
    safeTop,
    viewport.height - height - PANEL_EDGE_MARGIN,
  );
  return {
    left: clampValue(bounds.left, PANEL_EDGE_MARGIN, maxLeft),
    top: clampValue(bounds.top, safeTop, maxTop),
    width,
    height,
  };
}

export function getMaximizedFloatingTerminalBounds(): FloatingTerminalPanelBounds {
  const viewport = getViewport();
  const top = TITLEBAR_SAFE_TOP;
  return {
    left: MAXIMIZED_MARGIN,
    top,
    width: Math.max(1, viewport.width - MAXIMIZED_MARGIN * 2),
    height: Math.max(1, viewport.height - top - MAXIMIZED_BOTTOM_GAP),
  };
}

export function canAnchorFloatingTerminalPanelBounds(): boolean {
  const viewport = getViewport();
  return (
    viewport.width >= MIN_PANEL_WIDTH + PANEL_EDGE_MARGIN * 2 &&
    viewport.height >= MIN_PANEL_HEIGHT + TITLEBAR_SAFE_TOP + PANEL_EDGE_MARGIN
  );
}

export function resolveFloatingTerminalPanelBounds(
  layout?: FloatingTerminalLayout,
): FloatingTerminalPanelBounds {
  if (layout?.maximized) return getMaximizedFloatingTerminalBounds();
  const bounds = layout?.bounds;
  if (!bounds) return getDefaultFloatingTerminalBounds();
  const viewport = getViewport();
  return clampFloatingTerminalBounds({
    left:
      bounds.anchorX === "left"
        ? bounds.offsetX
        : viewport.width - bounds.width - bounds.offsetX,
    top:
      bounds.anchorY === "top"
        ? bounds.offsetY
        : viewport.height - bounds.height - bounds.offsetY,
    width: bounds.width,
    height: bounds.height,
  });
}

export function anchorFloatingTerminalPanelBounds(
  bounds: FloatingTerminalPanelBounds,
): FloatingTerminalAnchoredPanelBounds | null {
  if (!canAnchorFloatingTerminalPanelBounds()) {
    return null;
  }
  const viewport = getViewport();
  const anchorX: FloatingTerminalPanelAnchorX =
    bounds.left + bounds.width / 2 <= viewport.width / 2 ? "left" : "right";
  const anchorY: FloatingTerminalPanelAnchorY =
    bounds.top + bounds.height / 2 <= viewport.height / 2 ? "top" : "bottom";
  return {
    anchorX,
    anchorY,
    offsetX:
      anchorX === "left"
        ? bounds.left
        : viewport.width - bounds.left - bounds.width,
    offsetY:
      anchorY === "top"
        ? bounds.top
        : viewport.height - bounds.top - bounds.height,
    width: bounds.width,
    height: bounds.height,
  };
}

// Scope and storage are provided by Misty's per-device settings adapter.
export function normalizeFloatingTerminalLayout(
  stored: unknown,
): FloatingTerminalLayout | undefined {
  if (!stored || typeof stored !== "object") return;
  const raw = stored as Record<string, unknown>;
  if (typeof raw.maximized !== "boolean") return;
  if (!raw.bounds) return raw.maximized ? { maximized: true } : undefined;
  if (typeof raw.bounds !== "object") return;
  const { width, height, anchorX, anchorY, offsetX, offsetY } =
    raw.bounds as Record<string, unknown>;
  if (
    !isFiniteCoordinate(width) ||
    !isFiniteCoordinate(height) ||
    width <= 0 ||
    height <= 0 ||
    !isAnchorX(anchorX) ||
    !isAnchorY(anchorY) ||
    !isFiniteCoordinate(offsetX) ||
    !isFiniteCoordinate(offsetY)
  )
    return;
  return {
    maximized: raw.maximized,
    bounds: { width, height, anchorX, anchorY, offsetX, offsetY },
  };
}
