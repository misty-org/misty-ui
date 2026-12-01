import { afterEach, describe, expect, it, vi } from "vitest";
import { pointerPath, pointerTravelMs } from "./pointer_motion";

const reduce = (on: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: on && query.includes("reduce") }) as MediaQueryList);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("pointerTravelMs", () => {
  it("takes no time for no distance", () => {
    expect(pointerTravelMs(0)).toBe(0);
    expect(pointerTravelMs(Number.NaN)).toBe(0);
  });

  it("grows with distance between its shortest and longest", () => {
    const short = pointerTravelMs(2);
    const mid = pointerTravelMs(300);
    const far = pointerTravelMs(100_000);
    expect(short).toBe(160);
    expect(mid).toBeGreaterThan(short);
    expect(far).toBe(720);
  });

  it("jumps with reduced motion", () => {
    reduce(true);
    expect(pointerTravelMs(500)).toBe(0);
  });
});

describe("pointerPath", () => {
  it("has no path for a move under a pixel or with reduced motion", () => {
    expect(pointerPath({ x: 0, y: 0 }, { x: 0.5, y: 0 })).toBeNull();
    reduce(true);
    expect(pointerPath({ x: 0, y: 0 }, { x: 300, y: 0 })).toBeNull();
  });

  it("follows a streamed or tiny move straight", () => {
    reduce(false);
    for (const path of [pointerPath({ x: 0, y: 0 }, { x: 100, y: 0 }, true), pointerPath({ x: 0, y: 0 }, { x: 5, y: 0 })]) {
      expect(path!.ms).toBe(75);
      expect(path!.at(-1)).toEqual({ x: 0, y: 0 });
      expect(path!.at(2).x).toBeGreaterThan(0);
      expect(path!.at(0.5).y).toBe(0);
    }
  });

  it("curves a sent move and lands on the spot", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    const path = pointerPath({ x: 0, y: 0 }, { x: 100, y: 0 })!;
    expect(path.ms).toBe(pointerTravelMs(100));
    expect(path.at(0)).toEqual({ x: 0, y: 0 });
    expect(Math.abs(path.at(0.5).y)).toBeGreaterThan(0);
    expect(path.at(1).x).toBeCloseTo(100);
    expect(path.at(1).y).toBeCloseTo(0);
  });

  it("overshoots a long move a touch before settling", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const path = pointerPath({ x: 0, y: 0 }, { x: 0, y: 1000 })!;
    expect(path.at(0.85).y).toBeGreaterThan(1000);
    expect(path.at(0.95).y).toBeGreaterThan(1000);
    expect(path.at(1).y).toBeCloseTo(1000);
  });
});
