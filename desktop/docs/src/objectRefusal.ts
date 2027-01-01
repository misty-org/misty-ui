// SPDX-License-Identifier: Apache-2.0

const MARKER = "refused: ";
const CODE_SEPARATOR = "\u001f";

export function readCapabilityReasons(source: unknown): Record<string, string> {
  let raw: unknown = null;
  try {
    raw = (source as { capabilityReasons?: unknown } | null | undefined)?.capabilityReasons ?? null;
  } catch {
    return {};
  }
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1])),
  );
}

export function capabilityRefusal(
  selection: { capabilityReasons?: Record<string, string> } | null | undefined,
  capability: string,
  route?: (code: string) => string,
): string {
  const reason = selection?.capabilityReasons?.[capability];
  if (typeof reason !== "string" || !reason) return "";
  const [sentence, code = ""] = reason.split(CODE_SEPARATOR);
  const routed = code && typeof route === "function" ? String(route(code) ?? "") : "";
  if (routed) return routed;
  return sentence.startsWith(MARKER) ? sentence.slice(MARKER.length) : sentence;
}

export interface RefusedDragIo {
  setStatus: (text: string, kind?: string) => void;
}

export const REFUSED_DRAG_THRESHOLD_PX = 6;

export function createRefusedDrag(io: RefusedDragIo) {
  let armed: { x: number; y: number; sentence: string; said: boolean } | null = null;
  return {
    arm(event: { clientX: number; clientY: number }, sentence: string) {
      armed = sentence ? { x: event.clientX, y: event.clientY, sentence, said: false } : null;
    },
    move(event: { clientX: number; clientY: number; buttons: number }) {
      if (!armed) return false;
      if (event.buttons === 0) {
        armed = null;
        return false;
      }
      const far =
        Math.abs(event.clientX - armed.x) + Math.abs(event.clientY - armed.y) >=
        REFUSED_DRAG_THRESHOLD_PX;
      if (far && !armed.said) {
        armed.said = true;
        io.setStatus(armed.sentence, "error");
      }
      return true;
    },
    end() {
      armed = null;
    },
  };
}
