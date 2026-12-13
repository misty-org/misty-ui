// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent, MouseEvent } from "react";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import {
  a11yMirrorSlice,
  activateMirrorCheckbox,
  type A11yMirrorBox,
  type A11yMirrorCell,
  type A11yMirrorList,
  type A11yMirrorNode,
  type A11yMirrorRow,
  type A11yMirrorTable,
} from "../src/a11y_mirror";

function MirrorCheckbox({ box }: { box: A11yMirrorBox }) {
  const scope = useScope();
  if (!box.node) return <span role="checkbox" aria-checked={box.checked ? "true" : "false"} aria-label={box.label} />;
  const onClick = (event: MouseEvent<HTMLSpanElement>) => activateMirrorCheckbox(scope, box.node, event.nativeEvent);
  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === " ") activateMirrorCheckbox(scope, box.node, event.nativeEvent);
  };
  return (
    <span
      role="checkbox"
      aria-checked={box.checked ? "true" : "false"}
      aria-label={box.label}
      data-node={box.node}
      tabIndex={-1}
      onClick={onClick}
      onKeyDown={onKeyDown}
    />
  );
}

function MirrorCell({ cell }: { cell: A11yMirrorCell }) {
  const Tag = cell.heads ? "th" : "td";
  return (
    <Tag
      scope={cell.scope ?? undefined}
      role={cell.role ?? undefined}
      aria-selected={cell.selected === null ? undefined : cell.selected ? "true" : "false"}
      colSpan={cell.colSpan ?? undefined}
      rowSpan={cell.rowSpan ?? undefined}
    >
      {cell.blocks
        ? cell.blocks.map((block, at) => (block.kind === "table" ? <MirrorTable key={at} table={block.table} /> : <p key={at}>{block.text}</p>))
        : cell.text}
      {cell.boxes.map((box, at) => <MirrorCheckbox key={`box${at}`} box={box} />)}
    </Tag>
  );
}

function MirrorRows({ rows, grid }: { rows: readonly A11yMirrorRow[]; grid: boolean }) {
  return rows.map((row, at) => (
    <tr key={at} role={grid ? "row" : undefined}>
      {row.cells.map((cell, column) => <MirrorCell key={column} cell={cell} />)}
    </tr>
  ));
}

function MirrorTable({ table }: { table: A11yMirrorTable }) {
  return (
    <table role={table.grid ? "grid" : undefined} aria-multiselectable={table.grid ? "true" : undefined} aria-description={table.description ?? undefined}>
      {table.caption !== null ? <caption>{table.caption}</caption> : null}
      {table.head.length > 0 ? <thead><MirrorRows rows={table.head} grid={table.grid} /></thead> : null}
      <tbody><MirrorRows rows={table.body} grid={table.grid} /></tbody>
    </table>
  );
}

function MirrorListView({ list }: { list: A11yMirrorList }) {
  const items = list.items.map((item, at) => (
    <li key={at}>
      {item.text}
      {item.lists.map((nested, inner) => <MirrorListView key={`list${inner}`} list={nested} />)}
    </li>
  ));
  return list.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
}

function MirrorNode({ node }: { node: A11yMirrorNode }) {
  switch (node.kind) {
    case "heading": {
      const Tag = `h${node.level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      return <Tag>{node.text}</Tag>;
    }
    case "image":
      return <img src="data:," alt={node.alt} />;
    case "checkbox":
      return <p><MirrorCheckbox box={node.box} /></p>;
    case "list":
      return <MirrorListView list={node.list} />;
    case "table":
      return <MirrorTable table={node.table} />;
    default:
      return <p className={node.note ? "sr-only" : undefined}>{node.text}</p>;
  }
}

/** `editor.html`'s `#a11yDocument`: the off-screen structural mirror of the document, from `a11yMirrorSlice`
 *  (`a11y_mirror.ts`). */
export function A11yDocument() {
  const { t } = useT();
  const nodes = useSlice(a11yMirrorSlice, (state) => state.nodes);
  return (
    <div ref={useElementRef<HTMLDivElement>("a11yDocument")} id="a11yDocument" className="sr-only" role="document" aria-label={t("viewport.documentContent.label")}>
      {nodes.map((node, at) => <MirrorNode key={at} node={node} />)}
    </div>
  );
}
