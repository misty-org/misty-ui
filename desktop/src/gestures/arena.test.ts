import { describe, expect, it, vi } from "vitest";
import { arena, type ArenaMember } from "./arena";

const press = { clientX: 0, clientY: 0, pointerId: 1, pointerType: "touch" } as PointerEvent;

function member(name?: string, requireFail: string[] = []) {
  const one: ArenaMember = {
    name,
    requireFail,
    preventScroll: false,
    state: "failed",
    move: vi.fn(),
    win: vi.fn(),
    lose: vi.fn(),
    end: vi.fn(),
  };
  return one;
}

function fresh(...members: ArenaMember[]) {
  arena.members = [];
  arena.winner = null;
  arena.pointers.clear();
  for (const one of members) arena.join(one, press);
}

describe("gesture arena", () => {
  it("gives the touch to the first that asks, innermost first", () => {
    const inner = member("row");
    const outer = member("page");
    fresh(inner, outer);
    expect(arena.request(inner, press)).toBe(true);
    expect(inner.win).toHaveBeenCalledOnce();
    expect(outer.state).toBe("failed");
    expect(outer.lose).toHaveBeenCalledOnce();
    expect(arena.request(outer, press)).toBe(false);
  });

  it("makes a recognizer wait for the ones it requires to fail", () => {
    const row = member("row", ["edge-back"]);
    const edge = member("edge-back");
    fresh(row, edge);
    expect(arena.request(row, press)).toBe(false);
    expect(row.state).toBe("waiting");
    arena.fail(edge);
    expect(row.state).toBe("active");
    expect(row.win).toHaveBeenCalledOnce();
  });

  it("lets the required one win over the waiting one", () => {
    const row = member("row", ["edge-back"]);
    const edge = member("edge-back");
    fresh(row, edge);
    arena.request(row, press);
    expect(arena.request(edge, press)).toBe(true);
    expect(row.state).toBe("failed");
    expect(row.win).not.toHaveBeenCalled();
  });

  it("doesn't wait for a recognizer that never joined", () => {
    const row = member("row", ["edge-back"]);
    fresh(row);
    expect(arena.request(row, press)).toBe(true);
  });

  it("stops the page scrolling only for a winner that asks to", () => {
    const sheet = member("sheet");
    sheet.preventScroll = true;
    fresh(sheet);
    expect(arena.preventsScroll()).toBe(false);
    arena.request(sheet, press);
    expect(arena.preventsScroll()).toBe(true);
  });
});
