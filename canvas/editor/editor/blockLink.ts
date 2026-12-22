// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// "Copy link to block" and, for a shape on a board, "Copy link to shape" (BRD-21, board UX
// decision 1).
import { toast } from "../lib/store";

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The block and shape a deep link names (`#…&block=<id>&shape=<id>`); ids outside `[A-Za-z0-9_-]{1,64}` are dropped. */
export function linkTarget(hash: string): { blockId: string | null; shapeId: string | null } {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const ok = (v: string | null) => (v && ID.test(v) ? v : null);
  return { blockId: ok(q.get("block")), shapeId: ok(q.get("shape")) };
}

/** Copies the link to a block, or to a shape on a board block. */
export function copyLinkTo(blockId: string, shapeId?: string) {
  void navigator.clipboard?.writeText(`#block=${blockId}${shapeId ? `&shape=${shapeId}` : ""}`).catch(() => undefined);
  toast(`${shapeId ? "Shape" : "Block"} link copied. Paste it in a comment or a message.`, { icon: "link" });
}
