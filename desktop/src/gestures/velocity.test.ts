import { describe, expect, it } from "vitest";
import { axisAccepts, lockAxis, touchActionFor } from "./axis";
import { VelocityTracker } from "./velocity";

describe("VelocityTracker", () => {
  it("measures px a second over the latest samples", () => {
    const tracker = new VelocityTracker();
    for (let index = 0; index <= 10; index += 1) tracker.add(index * 10, index * 5, index * -2);
    const velocity = tracker.velocity();
    expect(velocity.x).toBeCloseTo(500, 6);
    expect(velocity.y).toBeCloseTo(-200, 6);
  });

  it("only counts the last tenth of a second", () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(200, 0, 0);
    tracker.add(250, 50, 0);
    tracker.add(300, 100, 0);
    expect(tracker.velocity().x).toBeCloseTo(1000, 6);
  });

  it("reads nothing once the finger has held still", () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(16, 40, 0);
    expect(tracker.velocity(16).x).toBeGreaterThan(0);
    expect(tracker.velocity(120)).toEqual({ x: 0, y: 0 });
  });

  it("keeps a ring of samples and forgets on reset", () => {
    const tracker = new VelocityTracker();
    for (let index = 0; index < 40; index += 1) tracker.add(index * 8, index * 4, 0);
    expect(tracker.velocity().x).toBeCloseTo(500, 6);
    tracker.reset();
    expect(tracker.velocity()).toEqual({ x: 0, y: 0 });
  });
});

describe("axis lock", () => {
  it("waits for the slop", () => {
    expect(lockAxis(3, 4, 8)).toBeNull();
    expect(lockAxis(9, 2, 8)).toBe("x");
    expect(lockAxis(-2, -12, 8)).toBe("y");
  });

  it("gives a diagonal to the page's scroll", () => {
    expect(lockAxis(10, 10, 8)).toBe("y");
  });

  it("takes only its own axis", () => {
    expect(axisAccepts("x", "x")).toBe(true);
    expect(axisAccepts("x", "y")).toBe(false);
    expect(axisAccepts("both", "y")).toBe(true);
  });

  it("leaves the other axis to the browser", () => {
    expect(touchActionFor("x")).toContain("pan-y");
    expect(touchActionFor("y")).toContain("pan-x");
    expect(touchActionFor("both")).toBe("none");
  });
});
