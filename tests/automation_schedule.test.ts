import { expect, it } from "vitest";
import {
  automationExpression,
  automationScheduleDraft,
  nextAutomationTime,
} from "../src/patterns/automations/automation_schedule";
import { automationScheduleTemplates } from "../src/patterns/automations/automation_templates";
const next = (expr: string, from = "2026-12-18T10:30:00.100Z") =>
  nextAutomationTime(expr, new Date(from))?.toISOString();

it("keeps UTC macros, editable presets and custom intervals across edits", () => {
  for (const value of [
    "@daily",
    "@weekly",
    "@hourly",
    "45 9 * * 1-5",
    "15 * * * *",
    "30 21 * * 4",
    "30 21 * * *",
    "every:25m",
    "*/15 9-17 * * 1,4",
  ]) {
    expect(automationExpression(automationScheduleDraft(value))).toBe(value);
  }
  expect(
    automationScheduleTemplates.map((template) =>
      automationExpression({
        preset: template.preset,
        time: template.time!,
        dayOfWeek: template.dayOfWeek ?? "0",
        customSchedule: "",
      }),
    ),
  ).toEqual(["0 9 * * 1-5", "0 14 * * 4", "30 16 * * *", "15 * * * *"]);
});

it("matches the server's minute boundary, weekday, Sunday and minimum interval rules", () => {
  expect(next("30 10 * * 1-5")).toBe("2026-12-21T10:30:00.000Z");
  expect(next("0 0 * * 7")).toBe(next("@weekly"));
  expect(next("every:5s")).toBe("2026-12-18T10:30:10.000Z");
  expect(next("*/15 9-17 * * 1,5")).toBe("2026-12-18T10:45:00.000Z");
  expect(next("0 0 29 2 *", "2028-02-23T14:00:00Z")).toBe(
    "2028-02-29T00:00:00.000Z",
  );
  expect(next("0 0 31 2 *")).toBeUndefined();
  for (const invalid of [
    "0 27 * * 1",
    "0 15 * * 1-7",
    "*/0 * * * *",
    "every:0m",
    "NaN",
    "toString",
    "@monthly",
  ]) {
    expect(next(invalid)).toBeUndefined();
  }
});
