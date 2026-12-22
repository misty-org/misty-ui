// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Insert ▸ Drop Cap. The engine owns the OOXML representation and layout; this
// module owns the small modal that reads and writes that public host API.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { defineModal, type ModalController, type ModalOptions } from "./modal";
import { t } from "./i18n";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

const MODES = new Set<unknown>(["none", "drop", "margin"]);

export interface DropCapState {
  mode: string;
  lines: number;
}

/** What the Drop Cap dialog renders: the picked mode and the lines field's text. */
export const dropCapSlice = defineSlice("dropCap", () => ({ mode: "none", lines: "3" }));

/** The dialog's own actions, for its component. */
export const dropCapActions = defineLocal("dropCap", () => ({
  close: () => {},
  submit: () => {},
}));

export interface DropCapIo {
  getDoc(): WasmDocument | null;
  selectionNode(): string | null | undefined;
  mutationBlocked(): unknown;
  apply(mode: string, lines: number): Promise<boolean> | boolean;
  registerModal?(element: HTMLElement, options: ModalOptions): ModalController;
  fallbackFocus?: ModalOptions["fallbackFocus"];
  status(message: string, kind?: string): void;
}

/** Normalizes the JSON returned by `WasmDocument.dropCap`. Exported so malformed
 * host data and the 1..=10 UI bound are testable without a browser. */
export function normalizeDropCap(value: unknown): DropCapState {
  let parsed = value as { mode?: unknown; lines?: unknown } | null | undefined;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = null;
    }
  }
  const mode = MODES.has(parsed?.mode) ? String(parsed?.mode) : "none";
  const numeric = Number(parsed?.lines);
  const lines = Number.isFinite(numeric)
    ? Math.min(10, Math.max(1, Math.round(numeric)))
    : 3;
  return { mode, lines };
}

/** Mounts the dialog over markup already present in `editor.html`.
 *
 * `io` supplies the application state this isolated surface needs:
 *   getDoc()              current WasmDocument
 *   selectionNode()       paragraph at the caret
 *   mutationBlocked()     review-mode policy, with its user-facing reason
 *   apply(mode, lines)    one gated, undoable edit through applyEditResult
 *   registerModal(...)    shared focus/dismissal contract
 *   status(message)       status-bar announcement
 */
export function createDropCapDialog(io: DropCapIo): { open(): void; close(): void } {
  const scope = currentScope();
  let reflected: DropCapState = { mode: "none", lines: 3 };

  const selectedMode = () => dropCapSlice.get(scope).mode;

  const modal = defineModal("dropCap", {
    initialFocus: () => elementOf(scope, `dropCapMode:${selectedMode()}`),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  function close() {
    modal.close();
  }

  function open() {
    const doc = io.getDoc();
    const node = io.selectionNode();
    if (!doc || !node || io.mutationBlocked()) return;
    try {
      reflected = normalizeDropCap(doc.dropCap(node));
    } catch (error) {
      console.warn("dropCap read ignored:", (error as { message?: unknown } | null)?.message ?? error);
      io.status(t("dropCap.readError"), "error");
      return;
    }
    dropCapSlice.set(scope, { mode: MODES.has(reflected.mode) ? reflected.mode : "none", lines: String(reflected.lines) });
    modal.open();
  }

  async function submit() {
    const next = normalizeDropCap({
      mode: selectedMode(),
      lines: dropCapSlice.get(scope).lines,
    });
    if (
      next.mode === reflected.mode &&
      (next.mode === "none" || next.lines === reflected.lines)
    ) {
      close();
      return;
    }
    const applied = await io.apply(next.mode, next.lines);
    if (!applied) return;
    close();
    io.status(t(next.mode === "none" ? "dropCap.removed" : "dropCap.applied"));
  }

  Object.assign(dropCapActions(scope), { close, submit: () => void submit() });

  return { open, close };
}
