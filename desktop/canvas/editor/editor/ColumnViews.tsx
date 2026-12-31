// SPDX-License-Identifier: Apache-2.0

import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "../lib/store";
import {
  MAX_COLUMNS,
  addColumn,
  gridTemplate,
  moveBoundary,
  removeColumn,
  stepBoundary,
  widthsAttr,
  widthsOf,
} from "./columns";

const GAP = 28;
const leftAt = (cum: number, i: number, n: number) =>
  `calc((100% - ${GAP * (n - 1)}px) * ${cum / 100} + ${GAP * i}px)`;

function isEmptyCol(col: NodeViewProps["node"]): boolean {
  return col.childCount === 1 && col.firstChild?.type.name === "paragraph" && col.firstChild.content.size === 0;
}

export function ColumnsView({ node, editor, getPos }: NodeViewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [resizing, setResizing] = useState(false);
  const [previewWidths, setPreviewWidths] = useState<number[] | null>(null);
  const editable = editor.isEditable;
  const n = node.childCount;
  const widths = previewWidths ?? widthsOf(node);
  const template = previewWidths
    ? previewWidths.map((x) => `minmax(0,${x}fr)`).join(" ")
    : gridTemplate(node.attrs.widths as string | null);

  const posNow = () => (typeof getPos === "function" ? (getPos() ?? -1) : -1);

  const commitWidths = (next: number[]) => {
    const pos = posNow();
    if (pos < 0) return;
    const cur = editor.view.state.doc.nodeAt(pos);
    if (!cur || cur.type.name !== "columns") return;
    editor.view.dispatch(
      editor.view.state.tr.setNodeMarkup(pos, undefined, { ...cur.attrs, widths: widthsAttr(next) }),
    );
  };

  let cum = 0;
  const controls: React.ReactNode[] = [];
  if (editable) {
    for (let i = 0; i < n; i++) {
      const start = cum;
      cum += widths[i] ?? 100 / n;
      const colNode = node.child(i);
      const colIndex = i;
      const endPct = cum;

      if (isEmptyCol(colNode)) {
        controls.push(
          <button
            key={`rm-${colIndex}`}
            type="button"
            className="colrm"
            aria-label={`Remove column ${colIndex + 1}`}
            title="Remove column"
            style={{ left: leftAt(start + (widths[colIndex] ?? 100 / n), colIndex, n) }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const p = posNow();
              if (p >= 0 && removeColumn(editor.view, p, colIndex)) {
                toast("Column removed", {
                  icon: "columns-2",
                  action: { label: "Undo", run: () => editor.commands.undo() },
                });
              }
            }}
          >
            <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Remove column</span>
          </button>,
        );
      }

      if (n < MAX_COLUMNS) {
        const last = colIndex === n - 1;
        controls.push(
          <button
            key={`add-${colIndex}`}
            type="button"
            className={`coladd${last ? " end" : ""}`}
            aria-label={last ? "Add a column at the end" : `Add a column after column ${colIndex + 1}`}
            title="Add column"
            style={{ left: last ? "100%" : leftAt(endPct, colIndex, n) }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const p = posNow();
              if (p >= 0) addColumn(editor.view, p, colIndex + 1);
            }}
          >
            <Plus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>,
        );
      }

      if (colIndex < n - 1) {
        const pct = Math.round(endPct);
        controls.push(
          <div
            key={`sep-${colIndex}`}
            className="colresize"
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={`Width of columns ${colIndex + 1} and ${colIndex + 2}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`Column ${colIndex + 1} ends at ${pct} percent`}
            title="Drag to resize, or use the arrow keys"
            style={{ left: leftAt(endPct, colIndex, n) }}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              e.stopPropagation();
              const next = stepBoundary(widthsOf(node), colIndex, e.key === "ArrowLeft" ? -1 : 1);
              if (next) commitWidths(next);
            }}
            onPointerDown={(e) => {
              const grid = wrapperRef.current;
              if (!grid) return;
              e.preventDefault();
              const target = e.currentTarget;
              target.setPointerCapture(e.pointerId);
              const box = grid.getBoundingClientRect();
              let last: number[] | null = null;
              setResizing(true);
              const move = (ev: PointerEvent) => {
                const next = moveBoundary(widthsOf(node), colIndex, ((ev.clientX - box.left) / box.width) * 100);
                if (next && next.join() !== (last ?? widthsOf(node)).join()) {
                  last = next;
                  setPreviewWidths(next);
                }
              };
              const up = () => {
                target.removeEventListener("pointermove", move);
                target.removeEventListener("pointerup", up);
                target.removeEventListener("pointercancel", up);
                setResizing(false);
                setPreviewWidths(null);
                if (last) commitWidths(last);
              };
              target.addEventListener("pointermove", move);
              target.addEventListener("pointerup", up);
              target.addEventListener("pointercancel", up);
            }}
          />,
        );
      }
    }
  }

  return (
    <NodeViewWrapper
      ref={wrapperRef}
      data-type="columns"
      data-widths={node.attrs.widths ? String(node.attrs.widths) : undefined}
      className={`cols${resizing ? " resizing" : ""}`}
      style={template ? { gridTemplateColumns: template } : undefined}
    >
      {editable ? (
        <div className="coltools" contentEditable={false}>
          {controls}
        </div>
      ) : null}
      <NodeViewContent className="contents" />
    </NodeViewWrapper>
  );
}

export function ColumnView({ node, editor, updateAttributes }: NodeViewProps) {
  const title = node.attrs.title as string | null | undefined;
  const editable = editor.isEditable;
  return (
    <NodeViewWrapper data-type="column" className="column">
      {title != null ? (
        <div className="coltitle" contentEditable={false}>
          {editable ? (
            <input
              aria-label="Column title"
              placeholder="Column title"
              maxLength={120}
              defaultValue={title}
              onBlur={(e) => {
                if (e.currentTarget.value !== title) updateAttributes({ title: e.currentTarget.value });
              }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter" || e.key === "ArrowDown") {
                  e.preventDefault();
                  if (e.currentTarget.value !== title) updateAttributes({ title: e.currentTarget.value });
                  editor.view.focus();
                } else if (e.key === "Escape") {
                  e.currentTarget.blur();
                  editor.view.focus();
                }
              }}
            />
          ) : (
            <div role="heading" aria-level={4}>
              {title}
            </div>
          )}
        </div>
      ) : null}
      <NodeViewContent />
    </NodeViewWrapper>
  );
}
