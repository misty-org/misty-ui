import {
  Fragment,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../class_names";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { Separator } from "./Separator";
import { SidePanel, SidePanelHeader } from "./SidePanel";
import { SplitHandle, SplitPane, SplitPanes } from "./SplitHandle";
import "./editor_dock_layout.css";

/** One of the four dockable edges around the Editor's code surface. */
export type EditorDockSide = "left" | "right" | "top" | "bottom";

/** Which blocks sit in each of the four dockable areas around the code surface. */
export type EditorDockAreas<Id extends string = string> = Record<EditorDockSide, readonly Id[]>;

/** Remembered percentage sizes for the four outer areas and each area's internal splits. */
export interface EditorDockSizes {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  areas?: Partial<Record<EditorDockSide, readonly number[]>>;
}

/** One dockable tool block rendered inside an EditorDockLayout area. */
export interface EditorDockBlock<Id extends string = string> {
  id: Id;
  /** Displayed block title and accessible region label. */
  name: string;
  /** Icon drawn beside the block title and inside the drag preview. */
  icon: LucideIcon;
  /** Optional header controls rendered inside the SidePanel header slot (e.g. session tabs). */
  header?: ReactNode;
  /** The block's body content. */
  content: ReactNode;
}

export interface EditorDockLayoutProps<Id extends string = string> {
  /** Which block IDs are docked into each of the four areas. */
  areas: EditorDockAreas<Id>;
  /** Definition for every block ID that can appear in `areas`. */
  blocks: Readonly<Partial<Record<Id, EditorDockBlock<Id>>>>;
  /** The center code surface (single or split editor). */
  center: ReactNode;
  /** Optional saved percentages for outer edges and stacked blocks. */
  sizes?: EditorDockSizes;
  /** Called whenever the user drags a split handle to resize an area or its blocks. */
  onSizesChange?(sizes: EditorDockSizes): void;
  /** Called when a block is dragged onto another area or reordered beside a sibling block. */
  onMoveBlock?(block: Id, side: EditorDockSide, target?: Id, before?: boolean): void;
  /** Called when the user closes a docked block from its header or Escape. */
  onCloseBlock?(block: Id): void;
  /** Optional double-click reset callback for outer split handles. */
  onResetSizes?(): void;
  className?: string;
}

interface DropSpot<Id extends string> {
  side: EditorDockSide;
  target?: Id;
  before: boolean;
  box: CSSProperties;
}

const isHorizontalSide = (side: EditorDockSide) => side === "top" || side === "bottom";

function findBlockSide<Id extends string>(
  areas: EditorDockAreas<Id>,
  block: Id,
): EditorDockSide | undefined {
  for (const side of ["left", "right", "top", "bottom"] as const) {
    if (areas[side].includes(block)) return side;
  }
  return undefined;
}

function defaultAreaBlockSize(count: number, index: number, saved?: readonly number[]): number {
  if (saved && saved.length === count && saved.every((n) => Number.isFinite(n) && n > 0)) {
    return saved[index]!;
  }
  return 100 / count;
}

/**
 * The Editor page's four-area docking layout built on `SplitPanes` and `SidePanel`: left, right,
 * top and bottom tool areas around a central code surface, counting as a single pane in the
 * window. People drag a block's header between any of the four areas or beside another block,
 * resize every split via its hairline seam, and hide or restore blocks without leaving the page.
 * Not for top-level window docking (that stays with the app shell) or a single side panel beside
 * a chat (use `FramedPage` with `SidePanel`).
 */
export function EditorDockLayout<Id extends string = string>({
  areas,
  blocks,
  center,
  sizes,
  onSizesChange,
  onMoveBlock,
  onCloseBlock,
  onResetSizes,
  className,
}: EditorDockLayoutProps<Id>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{
    block: Id;
    x: number;
    y: number;
    spot: DropSpot<Id> | null;
  } | null>(null);

  const visibleOn = (side: EditorDockSide): Id[] =>
    areas[side].filter((id) => Boolean(blocks[id]));

  const leftIds = visibleOn("left");
  const rightIds = visibleOn("right");
  const topIds = visibleOn("top");
  const bottomIds = visibleOn("bottom");

  const computeDropSpot = (block: Id, x: number, y: number): DropSpot<Id> | null => {
    const root = rootRef.current;
    if (!root) return null;
    const origin = root.getBoundingClientRect();
    const candidates = [...root.querySelectorAll<HTMLElement>("[data-dock-block]")];
    const hit = candidates.find((el) => {
      const rect = el.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    });
    if (!hit) return null;
    const hitId = hit.dataset.dockBlock;
    if (!hitId || hitId === block) return null;

    let rect = hit.getBoundingClientRect();
    const fx = rect.width > 0 ? (x - rect.left) / rect.width : 0.5;
    const fy = rect.height > 0 ? (y - rect.top) / rect.height : 0.5;
    let side: EditorDockSide;
    let target: Id | undefined;
    let before = false;

    if (hitId === "__center__") {
      const edges: [EditorDockSide, number][] = [
        ["left", fx],
        ["right", 1 - fx],
        ["top", fy],
        ["bottom", 1 - fy],
      ];
      edges.sort((a, b) => a[1] - b[1]);
      side = edges[0]![0];
      const existing = visibleOn(side).filter((id) => id !== block);
      target = existing[existing.length - 1];
      if (target) {
        const targetEl = root.querySelector<HTMLElement>(
          `[data-dock-block="${CSS.escape(target)}"]`,
        );
        if (targetEl) rect = targetEl.getBoundingClientRect();
      }
    } else {
      target = hitId as Id;
      const foundSide = findBlockSide(areas, target);
      if (!foundSide) return null;
      side = foundSide;
      before = (isHorizontalSide(side) ? fx : fy) < 0.5;
    }

    let left = rect.left - origin.left;
    let top = rect.top - origin.top;
    let width = rect.width;
    let height = rect.height;

    if (target) {
      if (isHorizontalSide(side)) {
        width /= 2;
        if (!before) left += width;
      } else {
        height /= 2;
        if (!before) top += height;
      }
    } else if (isHorizontalSide(side)) {
      if (side === "bottom") top += height * 0.7;
      height *= 0.3;
    } else {
      if (side === "right") left += width * 0.7;
      width *= 0.3;
    }

    return {
      side,
      target,
      before,
      box: { left, top, width, height },
    };
  };

  const handleHeaderPointerDown = (event: ReactPointerEvent, block: Id) => {
    if (!onMoveBlock || event.button !== 0) return;
    const target = event.target as Element | null;
    if (!target?.closest(".misty-side-panel-head") || target.closest("button, [role='tab']")) {
      return;
    }
    const startX = event.clientX;
    const startY = event.clientY;
    let moving = false;
    let currentSpot: DropSpot<Id> | null = null;

    const handleMove = (moveEvent: PointerEvent) => {
      if (!moving && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 6) {
        return;
      }
      moving = true;
      document.body.classList.add("misty-editor-dock-dragging");
      currentSpot = computeDropSpot(block, moveEvent.clientX, moveEvent.clientY);
      setDrag({ block, x: moveEvent.clientX, y: moveEvent.clientY, spot: currentSpot });
    };

    const cleanup = (endEvent: Event) => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      window.removeEventListener("keydown", handleEscape);
      document.body.classList.remove("misty-editor-dock-dragging");
      setDrag(null);
      if (moving && currentSpot && endEvent.type === "pointerup") {
        onMoveBlock(block, currentSpot.side, currentSpot.target, currentSpot.before);
      }
    };

    const handleEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") cleanup(keyEvent);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
    window.addEventListener("keydown", handleEscape);
  };

  const renderBlock = (id: Id) => {
    const def = blocks[id];
    if (!def) return null;
    return (
      <div
        data-dock-block={id}
        data-dock-draggable={onMoveBlock ? "" : undefined}
        data-dock-lifted={drag?.block === id ? "" : undefined}
        className="misty-editor-dock-block"
        onPointerDown={(event) => handleHeaderPointerDown(event, id)}
      >
        <SidePanel
          label={def.name}
          name={def.name}
          icon={def.icon}
          onClose={() => onCloseBlock?.(id)}
        >
          {def.header ? <SidePanelHeader>{def.header}</SidePanelHeader> : null}
          <Separator />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{def.content}</div>
        </SidePanel>
      </div>
    );
  };

  const renderArea = (side: EditorDockSide, ids: Id[]) => {
    const horizontal = isHorizontalSide(side);
    const savedArea = sizes?.areas?.[side];
    return (
      <SplitPanes
        key={`${side}:${ids.join(",")}`}
        direction={horizontal ? "horizontal" : "vertical"}
        className="h-full min-h-0 min-w-0 overflow-hidden"
        onLayout={(layout) => {
          if (!onSizesChange || layout.length !== ids.length) return;
          onSizesChange({
            ...sizes,
            areas: { ...sizes?.areas, [side]: layout },
          });
        }}
      >
        {ids.map((id, index) => (
          <Fragment key={id}>
            {index > 0 ? (
              <SplitHandle
                seam
                direction={horizontal ? "horizontal" : "vertical"}
                label={`Resize ${side} blocks`}
                onDoubleClick={onResetSizes}
              />
            ) : null}
            <SplitPane
              id={`${side}-${id}`}
              order={index}
              minSize={16}
              defaultSize={defaultAreaBlockSize(ids.length, index, savedArea)}
              className="flex min-h-0 min-w-0 flex-col overflow-hidden"
            >
              {renderBlock(id)}
            </SplitPane>
          </Fragment>
        ))}
      </SplitPanes>
    );
  };

  const leftSize = sizes?.left ?? 18;
  const rightSize = sizes?.right ?? 26;
  const topSize = sizes?.top ?? 32;
  const bottomSize = sizes?.bottom ?? 28;
  const middleWidth = Math.max(
    30,
    100 - (leftIds.length ? leftSize : 0) - (rightIds.length ? rightSize : 0),
  );
  const centerHeight = Math.max(
    25,
    100 - (topIds.length ? topSize : 0) - (bottomIds.length ? bottomSize : 0),
  );

  const verticalKey = `${topIds.length > 0 ? "t" : ""}-c-${bottomIds.length > 0 ? "b" : ""}`;
  const horizontalKey = `${leftIds.length > 0 ? "l" : ""}-m-${rightIds.length > 0 ? "r" : ""}`;

  const middleColumn = (
    <SplitPanes
      key={verticalKey}
      direction="vertical"
      className="h-full min-h-0 min-w-0 overflow-hidden"
      onLayout={(layout) => {
        if (!onSizesChange) return;
        let cursor = 0;
        const next: EditorDockSizes = { ...sizes };
        if (topIds.length) next.top = layout[cursor++];
        cursor += 1;
        if (bottomIds.length) next.bottom = layout[cursor++];
        onSizesChange(next);
      }}
    >
      {topIds.length > 0 ? (
        <>
          <SplitPane
            id="editor-dock-top"
            order={0}
            minSize={14}
            defaultSize={topSize}
            className="flex min-h-0 min-w-0 flex-col overflow-hidden"
          >
            {renderArea("top", topIds)}
          </SplitPane>
          <SplitHandle
            seam
            direction="vertical"
            label="Resize top area"
            onDoubleClick={onResetSizes}
          />
        </>
      ) : null}
      <SplitPane
        id="editor-dock-center"
        order={1}
        minSize={25}
        defaultSize={centerHeight}
        className="flex min-h-0 min-w-0 flex-col overflow-hidden"
      >
        <div
          data-dock-block="__center__"
          className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        >
          {center}
        </div>
      </SplitPane>
      {bottomIds.length > 0 ? (
        <>
          <SplitHandle
            seam
            direction="vertical"
            label="Resize bottom area"
            onDoubleClick={onResetSizes}
          />
          <SplitPane
            id="editor-dock-bottom"
            order={2}
            minSize={14}
            defaultSize={bottomSize}
            className="flex min-h-0 min-w-0 flex-col overflow-hidden"
          >
            {renderArea("bottom", bottomIds)}
          </SplitPane>
        </>
      ) : null}
    </SplitPanes>
  );

  const draggedDef = drag ? blocks[drag.block] : undefined;
  const DraggedIcon = draggedDef?.icon;

  return (
    <div ref={rootRef} data-slot="editor-dock-layout" className={cn("misty-editor-dock", className)}>
      <SplitPanes
        key={horizontalKey}
        direction="horizontal"
        className="h-full min-h-0 min-w-0 overflow-hidden"
        onLayout={(layout) => {
          if (!onSizesChange) return;
          let cursor = 0;
          const next: EditorDockSizes = { ...sizes };
          if (leftIds.length) next.left = layout[cursor++];
          cursor += 1;
          if (rightIds.length) next.right = layout[cursor++];
          onSizesChange(next);
        }}
      >
        {leftIds.length > 0 ? (
          <>
            <SplitPane
              id="editor-dock-left"
              order={0}
              minSize={12}
              defaultSize={leftSize}
              className="flex min-h-0 min-w-0 flex-col overflow-hidden"
            >
              {renderArea("left", leftIds)}
            </SplitPane>
            <SplitHandle
              seam
              direction="horizontal"
              label="Resize left area"
              onDoubleClick={onResetSizes}
            />
          </>
        ) : null}
        <SplitPane
          id="editor-dock-middle"
          order={1}
          minSize={30}
          defaultSize={middleWidth}
          className="flex min-h-0 min-w-0 flex-col overflow-hidden"
        >
          {middleColumn}
        </SplitPane>
        {rightIds.length > 0 ? (
          <>
            <SplitHandle
              seam
              direction="horizontal"
              label="Resize right area"
              onDoubleClick={onResetSizes}
            />
            <SplitPane
              id="editor-dock-right"
              order={2}
              minSize={16}
              defaultSize={rightSize}
              className="flex min-h-0 min-w-0 flex-col overflow-hidden"
            >
              {renderArea("right", rightIds)}
            </SplitPane>
          </>
        ) : null}
      </SplitPanes>
      {drag?.spot ? (
        <div className="misty-editor-dock-drop" style={drag.spot.box} aria-hidden="true" />
      ) : null}
      {drag && draggedDef && DraggedIcon ? (
        <Surface
          tone="card"
          edge="hairline"
          radius="lg"
          className="misty-editor-dock-ghost"
          style={{ left: drag.x + 12, top: drag.y + 12 }}
          aria-hidden="true"
        >
          <DraggedIcon aria-hidden="true" />
          <Text size="control">{draggedDef.name}</Text>
        </Surface>
      ) : null}
    </div>
  );
}
