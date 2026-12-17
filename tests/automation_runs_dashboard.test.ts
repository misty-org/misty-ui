import { expect, it } from "vitest";
import { countAutomationRunOutcomes } from "../src/patterns/automations/automation_runs_dashboard";

it("counts recorded replies and failures across windows while skipping future and incomplete runs", () => {
  const now = Date.parse("2026-12-15T12:00:00Z");
  const day = 86400000;
  expect(
    countAutomationRunOutcomes(
      [
        { at: now, outcome: "reply" },
        { at: now + 1, outcome: "reply" },
        { at: now, outcome: "active" },
        { at: now, outcome: "stopped" },
        { at: now, outcome: "unavailable" },
        { at: now - day, outcome: "failed" },
        { at: now - day - 1, outcome: "failed" },
        { at: now - 7 * day, outcome: "reply" },
        { at: now - 7 * day - 1, outcome: "failed" },
      ],
      now,
    ),
  ).toEqual({ replies24h: 1, failed24h: 1, replies7d: 2, failed7d: 2 });
});
