// SPDX-License-Identifier: Apache-2.0

import type { ObjectHitPayload, WasmDocument } from "../pkg/misty_docs_wasm";
import { resolvePointerCursor } from "./pointerCursor";
import { editorSignal } from "./domRoot";
import { setRootStyle } from "./rootState";

export interface PointerHoverPage {
  readonly pageNumber: number;
  readonly canvas?: HTMLElement | null;
}

export interface PointerHoverPoint {
  readonly clientX: number;
  readonly clientY: number;
  readonly modifier?: boolean;
}

export interface PointerHoverHandleDrag {
  readonly handleKind?: number;
}

export interface PointerHoverState {
  readonly resizeDrag?: PointerHoverHandleDrag | null;
  readonly cropDrag?: PointerHoverHandleDrag | null;
  readonly moveDrag?: unknown;
  readonly tableDrag?: string | null;
  readonly tableStripDrag?: string | null;
  readonly textDrag?: unknown;
  readonly formatPainting?: boolean;
  readonly editsBlocked?: boolean;
  readonly geometryBlocked?: boolean;
  readonly inRunningStory?: boolean;
  readonly insideObjectNode?: string | null;
}

export interface PointerHoverLink {
  readonly kind?: string;
  readonly anchor?: string | null;
  readonly url?: string | null;
}

export interface PointerHoverObjectCapabilities {
  readonly canMove?: boolean;
  readonly canMoveInText?: boolean;
}

export interface PointerHoverHost<P extends PointerHoverPage> {
  doc(): WasmDocument | null;
  pages(): readonly P[];
  materializedPages(): Iterable<P>;
  pointToTwip(page: P, event: PointerHoverPoint): { x: number; y: number };
  linkAt(page: P, event: PointerHoverPoint): PointerHoverLink | null | undefined;
  pointInsideObject(node: string, page: P, x: number, y: number): boolean;
  objectCapabilities(payload: ObjectHitPayload): PointerHoverObjectCapabilities;
  tableBoundaryAt?(page: P, event: PointerHoverPoint): string;
  tableGutterAt?(page: P, event: PointerHoverPoint): unknown;
  tocEntryAt?(node: string, offset: number): unknown;
  followHint?(): string;
  state(): PointerHoverState;
}

export interface PointerHoverProbe {
  drag?: string;
  handle?: number;
  rotation?: number;
  onPage?: boolean;
  formatPainting?: boolean;
  editsBlocked?: boolean;
  geometryBlocked?: boolean;
  inRunningStory?: boolean;
  band?: string;
  insideObject?: boolean;
  object?: { canMove: boolean; canMoveInText: boolean };
  tableBoundary?: string;
  formCheckbox?: boolean;
  link?: boolean;
  linkKind?: "internal" | "external";
  followModifier?: boolean;
  linkTarget?: string;
  contentsEntry?: boolean;
}

function dragOf(state: PointerHoverState): string {
  if (state.resizeDrag) return "object-resize";
  if (state.cropDrag) return "object-crop";
  if (state.moveDrag) return "object-move";
  if (state.tableDrag) return state.tableDrag;
  if (state.tableStripDrag) return state.tableStripDrag;
  return state.textDrag ? "text" : "";
}

export interface PointerHover<P extends PointerHoverPage> {
  dragKind: () => string;
  clear(): void;
  schedule(page: P | null, event: { clientX: number; clientY: number; ctrlKey?: boolean; metaKey?: boolean }): void;
  modifierChanged(held: boolean): void;
}

interface PendingHover<P> {
  page: P | null;
  clientX: number;
  clientY: number;
  modifier: boolean;
}

export function createPointerHover<P extends PointerHoverPage>(host: PointerHoverHost<P>): PointerHover<P> {
  let frame = 0;
  let pending: PendingHover<P> | null = null;
  let resting: { page: P; clientX: number; clientY: number } | null = null;

  function apply(page: P | null, cursor: string | null, target: string) {
    setRootStyle("body", "cursor", !page && cursor ? cursor : "");
    for (const sheet of host.materializedPages()) {
      if (!sheet.canvas) continue;
      const mine = !page || sheet === page;
      sheet.canvas.style.cursor = mine && cursor ? cursor : "";
      if (mine && cursor) sheet.canvas.dataset.pointerTarget = target;
      else delete sheet.canvas.dataset.pointerTarget;
    }
  }

  function tipLink(page: P | null, probe: PointerHoverProbe | null) {
    for (const sheet of host.materializedPages()) {
      if (!sheet.canvas) continue;
      if (sheet === page && probe) {
        const follow = probe.linkKind === "internal" ? "" : host.followHint?.() ?? "";
        sheet.canvas.title = [probe.linkTarget, follow].filter(Boolean).join("\n");
      } else if (sheet.canvas.title) {
        sheet.canvas.removeAttribute("title");
      }
    }
  }

  function probeAt(page: P, event: PointerHoverPoint, state: PointerHoverState): PointerHoverProbe {
    const doc = host.doc()!;
    const { x, y } = host.pointToTwip(page, event);
    const probe: PointerHoverProbe = {
      onPage: true,
      formatPainting: state.formatPainting,
      editsBlocked: state.editsBlocked,
      geometryBlocked: state.geometryBlocked,
      inRunningStory: state.inRunningStory,
      band: doc.bandAt(page.pageNumber, x, y) || "",
      insideObject:
        !!state.insideObjectNode && host.pointInsideObject(state.insideObjectNode, page, x, y),
    };
    if (!probe.insideObject) {
      const object = doc.objectAt(page.pageNumber, x, y);
      if (object) {
        const can = host.objectCapabilities(object);
        probe.object = { canMove: can.canMove === true, canMoveInText: can.canMoveInText === true };
        object.free?.();
        return probe;
      }
    }
    if (host.tableGutterAt?.(page, event)) return probe;
    probe.tableBoundary = host.tableBoundaryAt?.(page, event) || "";
    if (probe.tableBoundary) return probe;
    const hit = doc.hitTest(page.pageNumber, x, y);
    let hitNode: string | null = null;
    let hitOffset = 0;
    if (hit) {
      hitNode = hit.node;
      hitOffset = hit.offset;
      probe.formCheckbox = !!doc.formCheckboxAt(hit.node, hit.offset);
      hit.free?.();
    }
    if (!probe.formCheckbox) {
      const link = host.linkAt(page, event);
      probe.link = !!link;
      if (link) {
        probe.linkKind = link.kind === "internal" ? "internal" : "external";
        probe.followModifier = event.modifier === true;
        probe.linkTarget = link.kind === "internal" ? `#${link.anchor ?? ""}` : link.url ?? "";
      }
    }
    if (!probe.link && hitNode) probe.contentsEntry = !!host.tocEntryAt?.(hitNode, hitOffset);
    return probe;
  }

  const router: PointerHover<P> = {
    dragKind: () => dragOf(host.state()),

    clear() {
      pending = null;
      resting = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      apply(null, "", "");
    },

    schedule(page, event) {
      pending = { page, clientX: event.clientX, clientY: event.clientY, modifier: !!(event.ctrlKey || event.metaKey) };
      resting = page ? { page, clientX: event.clientX, clientY: event.clientY } : null;
      run();
    },

    modifierChanged(held) {
      if (!resting) return;
      pending = { ...resting, modifier: held };
      run();
    },
  };

  function run() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const at = pending;
      pending = null;
      if (!host.doc() || !at) return;
      const state = host.state();
      const drag = dragOf(state);
      if (!drag && !host.pages().includes(at.page!)) return;
      const probe: PointerHoverProbe = drag
        ? {
            drag,
            handle: state.resizeDrag?.handleKind ?? state.cropDrag?.handleKind ?? 0,
            rotation: 0,
          }
        : probeAt(at.page!, at, state);
      const { target, cursor } = resolvePointerCursor(probe);
      apply(drag ? null : at.page, cursor, target);
      tipLink(drag ? null : at.page, probe.link ? probe : null);
    });
  }

  if (typeof window !== "undefined") {
    const chord = (event: KeyboardEvent) => {
      if (event.key === "Control" || event.key === "Meta") router.modifierChanged(!!(event.ctrlKey || event.metaKey));
    };
    window.addEventListener("keydown", chord, { capture: true, signal: editorSignal() });
    window.addEventListener("keyup", chord, { capture: true, signal: editorSignal() });
    window.addEventListener("blur", () => router.modifierChanged(false), { signal: editorSignal() });
  }
  return router;
}
