// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { OUTLINE_MAX_LEVEL } from "../src/fold_view";
import { outlineHandlers, outlineItemRef, outlineKey, outlineSlice, roveOutline, type OutlineRowView } from "../src/outline_panel";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The Outline panel's heading tree (`outline_panel.ts`), rendered inside `#outlineBody` from `outlineSlice`: ARIA's
 *  tree pattern, one tab stop, a real disclosure button per row that has children. */
export function OutlineTree() {
  const scope = useScope();
  const rows = useSlice(outlineSlice, (state) => state.rows);
  const emptyText = useSlice(outlineSlice, (state) => state.emptyText);
  const labels = useSlice(outlineSlice, (state) => state.labels);
  if (!rows) return null;
  if (!rows.length) return <div className="outline-empty">{emptyText}</div>;
  return (
    <div className="outline-tree" role="tree" aria-label={labels.tree || undefined} onKeyDown={(event) => outlineKey(scope, event.nativeEvent)}>
      {rows.map((row, at) => (
        <OutlineTreeRow key={`${at}:${row.node}`} row={row} at={at} />
      ))}
    </div>
  );
}

function OutlineTreeRow({ row, at }: { row: OutlineRowView; at: number }) {
  const scope = useScope();
  const itemRef = useElementRef<HTMLButtonElement>(outlineItemRef(at));
  const labels = useSlice(outlineSlice, (state) => state.labels);
  const toggleEnabled = useSlice(outlineSlice, (state) => state.toggleEnabled);
  const withheld = useSlice(outlineSlice, (state) => state.toggleWithheldReason);
  const active = useSlice(outlineSlice, (state) => state.activeNode === row.node);
  const roved = useSlice(outlineSlice, (state) => state.roveIndex === at);
  const indent = Math.min(OUTLINE_MAX_LEVEL, row.level);
  const label = row.collapsed ? labels.expand : labels.collapse;
  return (
    <div
      className="outline-row"
      role="treeitem"
      aria-level={row.level}
      aria-posinset={row.posinset}
      aria-setsize={row.setsize}
      // `aria-expanded` belongs ONLY on a node that can be opened: putting
      // `false` on a leaf tells a screen reader there is something to open and
      // then there is not.
      aria-expanded={row.hasChildren ? !row.collapsed : undefined}
    >
      {row.hasChildren ? (
        <button
          type="button"
          className="outline-twisty"
          title={!toggleEnabled && withheld ? withheld : label || undefined}
          aria-label={label || undefined}
          tabIndex={-1}
          aria-disabled={toggleEnabled ? undefined : "true"}
          onClick={
            toggleEnabled
              ? (event) => {
                  // The disclosure is not the row: clicking it folds, and must not also
                  // move the caret.
                  event.stopPropagation();
                  outlineHandlers(scope).onToggle?.(row.node, !row.collapsed);
                }
              : undefined
          }
        >
          <span className="ms" aria-hidden="true">
            {row.collapsed ? "chevron_right" : "expand_more"}
          </span>
        </button>
      ) : (
        <span className="outline-twisty" aria-hidden="true" />
      )}
      <button
        ref={itemRef}
        type="button"
        className={`outline-item lvl-${indent}${active ? " is-active" : ""}`}
        data-node={row.node}
        data-level={String(row.level)}
        data-collapsed={row.collapsed ? "1" : "0"}
        data-children={row.hasChildren ? "1" : "0"}
        title={row.text}
        tabIndex={roved ? 0 : -1}
        aria-current={active ? "location" : undefined}
        onClick={() => {
          roveOutline(scope, at);
          outlineHandlers(scope).onPick?.(row.node);
        }}
      >
        {row.text}
      </button>
    </div>
  );
}
