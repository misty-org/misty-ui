// SPDX-License-Identifier: Apache-2.0

import { toast } from "../lib/store";

const ID = /^[A-Za-z0-9_-]{1,64}$/;

export function linkTarget(hash: string): { blockId: string | null; shapeId: string | null } {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const ok = (v: string | null) => (v && ID.test(v) ? v : null);
  return { blockId: ok(q.get("block")), shapeId: ok(q.get("shape")) };
}

export function copyLinkTo(blockId: string, shapeId?: string) {
  void navigator.clipboard?.writeText(`#block=${blockId}${shapeId ? `&shape=${shapeId}` : ""}`).catch(() => undefined);
  toast(`${shapeId ? "Shape" : "Block"} link copied. Paste it in a comment or a message.`, { icon: "link" });
}
