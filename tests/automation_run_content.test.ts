import { expect, it } from "vitest";
import {
  getAutomationRunContent,
  formatAutomationTokens,
  formatAutomationCost,
} from "../src/patterns/automations/automation_run_content";

const run = {
  prompt: "Run tests",
  promptChanged: false,
  state: "completed",
} as const;

it("prefers a nonempty saved result, keeping whitespace, before a recorded error or placeholder", () => {
  expect(
    getAutomationRunContent({
      ...run,
      outputSnapshot: { content: "  ok\n" },
      error: "old",
    }),
  ).toBe("  ok\n");
  expect(
    getAutomationRunContent({
      ...run,
      outputSnapshot: { content: "\n" },
      error: "failed",
    }),
  ).toBe("failed");
  expect(getAutomationRunContent(run, "")).toBe("");
});

it("uses Orca’s rounded token suffixes and fractional cent precision", () => {
  expect(
    [0, 19, 1_250, 999_500, 999_500_000].map((n) =>
      formatAutomationTokens(n, "en-US"),
    ),
  ).toEqual(["0", "19", "1.3k", "1.0M", "1.0B"]);
  expect(formatAutomationCost(0)).toBe("$0.00");
  expect(formatAutomationCost(0.0042)).toBe("$0.0042");
  expect(formatAutomationCost(1.5678)).toBe("$1.57");
});
