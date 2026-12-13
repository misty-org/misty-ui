// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { contextMenuHooks, contextMenuSlice, type MenuLevelView } from "../../src/menu_render";
import { useElementRef, useScope, useSlice } from "../../src/scope";
import { MenuRows, menuNoteId } from "./MenuRows";

function MenuLevelPanel({ level, depth, next }: { level: MenuLevelView; depth: number; next: MenuLevelView | undefined }) {
  const scope = useScope();
  const ref = useElementRef<HTMLDivElement>(`contextMenu:${depth}`);
  const style = level.left === null || level.top === null ? undefined : { left: `${level.left}px`, top: `${level.top}px` };
  return (
    <div ref={ref} className="context-menu editor-submenu" role="menu" aria-label={level.label} aria-describedby={menuNoteId(level.entries, depth)} style={style}>
      <MenuRows entries={level.entries} depth={depth} index={level.index} openIndex={next?.parentIndex ?? -1} hooks={contextMenuHooks(scope).hooks} />
    </div>
  );
}

/** The editor's context menu and its submenu flyouts, rendered from `contextMenuSlice`: the root is always there
 *  (hidden while closed), each flyout only while it is open. `editor_menu_render.ts` drives it. */
export function ContextMenuLayer() {
  const scope = useScope();
  const levels = useSlice(contextMenuSlice, (state) => state.levels);
  const ref = useElementRef<HTMLDivElement>("contextMenu:0");
  const root = levels[0];
  const style = !root || root.left === null || root.top === null ? undefined : { left: `${root.left}px`, top: `${root.top}px` };
  return (
    <>
      <div
        ref={ref}
        className="context-menu editor-context-menu"
        hidden={!root}
        role="menu"
        aria-label="Editor commands"
        aria-describedby={root ? menuNoteId(root.entries, 0) : undefined}
        style={style}
      >
        {root ? <MenuRows entries={root.entries} depth={0} index={root.index} openIndex={levels[1]?.parentIndex ?? -1} hooks={contextMenuHooks(scope).hooks} /> : null}
      </div>
      {levels.slice(1).map((level, offset) => (
        <MenuLevelPanel key={`${offset + 1}:${level.parentIndex}`} level={level} depth={offset + 1} next={levels[offset + 2]} />
      ))}
    </>
  );
}
