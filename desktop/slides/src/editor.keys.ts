// SPDX-License-Identifier: Apache-2.0

import { status } from "./editor.core";
import { command, run } from "./commands";
import * as text from "./editor.text";

type ShortcutTarget = string | ((editing: boolean) => string);

const SHORTCUTS = new Map<string, ShortcutTarget>([
  ["Ctrl+F", "edit.find"],
  ["Ctrl+H", "edit.replace"],
  ["Ctrl+P", "file.print"],
  ["Ctrl+K", "insert.link"],
  ["Ctrl+G", "arrange.group"],
  ["Ctrl+Shift+G", "arrange.ungroup"],
  ["Ctrl+]", (editing) => (editing ? "font.increase" : "arrange.bring-forward")],
  ["Ctrl+[", (editing) => (editing ? "font.decrease" : "arrange.send-backward")],
  ["Ctrl+Shift+]", "arrange.bring-to-front"],
  ["Ctrl+Shift+[", "arrange.send-to-back"],
  ["Ctrl+Shift+.", "font.increase"],
  ["Ctrl+Shift+,", "font.decrease"],
  ["Ctrl+E", "para.center"],
  ["Ctrl+L", "para.left"],
  ["Ctrl+R", "para.right"],
  ["Ctrl+J", "para.justify"],
  ["Ctrl+B", "font.bold"],
  ["Ctrl+I", "font.italic"],
  ["Ctrl+U", "font.underline"],
  ["Ctrl+Space", "font.clear"],
  ["Ctrl+=", "font.subscript"],
  ["Ctrl+Shift+=", "font.superscript"],
  ["Ctrl+Shift+F", "font.dialog"],
  ["Ctrl+Shift+P", "font.dialog"],
  ["Ctrl+Shift+C", "home.format-painter"],
  ["Ctrl+Alt+V", "edit.paste-keep-source"],
  ["Ctrl+Alt+M", "review.new-comment"],
  ["Ctrl+D", "edit.duplicate"],
  ["Ctrl+M", "home.new-slide"],
  ["Ctrl+S", "file.save"],
  ["Ctrl+O", "file.open"],
  ["Ctrl+Shift+S", "file.save-copy"],
  ["F12", "file.save-copy"],
  ["F7", "review.spelling"],
  ["F5", "slideshow.from-beginning"],
  ["Shift+F5", "slideshow.from-current"],
  ["Alt+F5", "slideshow.presenter-view"],
  ["Alt+Shift+ArrowRight", "para.indent-more"],
  ["Alt+Shift+ArrowLeft", "para.indent-less"],
]);

const CODES: Record<string, string> = {
  BracketRight: "]",
  BracketLeft: "[",
  Period: ".",
  Comma: ",",
  Space: "Space",
  Equal: "=",
};

export function combo(e: KeyboardEvent): string {
  const mods: string[] = [];
  if (e.ctrlKey || e.metaKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  let key: string | undefined = CODES[e.code];
  if (!key) key = /^Key[A-Z]$/.test(e.code || "") ? e.code.slice(3) : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [...mods, key].join("+");
}

export function commandFor(e: KeyboardEvent, editing = text.editing()): string | null {
  const v = SHORTCUTS.get(combo(e));
  if (!v) return null;
  return typeof v === "function" ? v(editing) : v;
}

export function handle(e: KeyboardEvent): boolean {
  const id = commandFor(e);
  if (!id) return false;
  e.preventDefault();
  e.stopPropagation();
  const c = command(id);
  if (!c) { status(`${combo(e)} is not available in this build`); return true; }
  if (c.enabled && !c.enabled()) {
    const label = (c.label || id).replace(/\s*\(.*\)\s*$/, "");
    status(c.reason ? `${label} is not available yet` : `${label} is not available here`);
    return true;
  }
  run(id);
  return true;
}

