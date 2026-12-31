import { describe, expect, it } from "vitest";
import { drawnRange, movedTo, rangeOn, resizedTo } from "../desktop/src/patterns/calendarDrag";

const at = (day: string, minute: number, whole = false) => ({ day, minute, whole });
const call = { day: "2026-12-22", lastDay: "2026-12-22", startMinute: 600, endMinute: 660 };

describe("calendar drags", () => {
  it("moves an item to another day in quarters of an hour, keeping its length", () => {
    expect(movedTo("a", call, at("2026-12-22", 610), at("2026-12-24", 662))).toEqual({
      at: { day: "2026-12-24", lastDay: "2026-12-24", startMinute: 645, endMinute: 705 },
      change: { id: "a", kind: "shift", startBy: 2925, endBy: 2925 },
    });
  });

  it("keeps a time that isn't on a quarter when it moves straight across", () => {
    const odd = { ...call, startMinute: 610, endMinute: 640 };
    const { change } = movedTo("a", odd, at("2026-12-22", 620), at("2026-12-23", 623));
    expect(change).toEqual({ id: "a", kind: "shift", startBy: 1440, endBy: 1440 });
  });

  it("changes nothing when an item is put back", () => {
    expect(movedTo("a", call, at("2026-12-22", 610), at("2026-12-22", 612)).change).toBeNull();
  });

  it("goes between the hours and the row of whole days", () => {
    expect(
      movedTo("a", call, at("2026-12-22", 610), at("2026-12-23", -20, true)).change,
    ).toEqual({ id: "a", kind: "all-day", daysBy: 1 });
    const whole = { day: "2026-12-22", lastDay: "2026-12-23" };
    expect(movedTo("a", whole, at("2026-12-22", -20, true), at("2026-12-22", 550))).toEqual({
      at: { day: "2026-12-22", lastDay: "2026-12-22", startMinute: 540, endMinute: 570 },
      change: { id: "a", kind: "timed", daysBy: 0, startMinute: 540 },
    });
  });

  it("pulls an edge no further than a quarter of an hour from the other", () => {
    const { change } = resizedTo("a", call, "end", at("2026-12-22", 658), at("2026-12-22", 300));
    expect(change).toEqual({ id: "a", kind: "shift", startBy: 0, endBy: -45 });
  });

  it("draws new hours in either direction, and over midnight", () => {
    expect(drawnRange(at("2026-12-22", 610), at("2026-12-22", 545))).toEqual({
      day: "2026-12-22",
      lastDay: "2026-12-22",
      startMinute: 540,
      endMinute: 615,
    });
    const over = drawnRange(at("2026-12-22", 1380), at("2026-12-23", 60));
    expect(rangeOn(over, "2026-12-22")).toEqual({ startMinute: 1380, endMinute: 1440 });
    expect(rangeOn(over, "2026-12-23")).toEqual({ startMinute: 0, endMinute: 60 });
  });
});
