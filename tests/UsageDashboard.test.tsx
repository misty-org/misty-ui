import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { UsageDashboard, type UsageDashboardProps } from "../desktop/src/patterns/usage/UsageDashboard";
import { parseUsagePriceForm, usagePriceForm } from "@misty-ui/shared/patterns/usage/usagePriceForm";
import { buildChart } from "@misty-ui/shared/patterns/usage/usageChart";
afterEach(cleanup);
const props: UsageDashboardProps = {
  providers: [],
  display: "used",
  options: { metric: "tokens", windowDays: 30, hiddenProviders: [], overrides: {} },
  onChange: vi.fn(),
  onClose: vi.fn(),
  onRefresh: vi.fn(),
};
it("gives each provider an independent scale contribution and orders layers by total", () => {
  const days = ["2026-12-11", "2026-12-12", "2026-12-13"];
  const daily = new Map([
    [
      days[0]!,
      {
        byProvider: new Map([
          ["codex", { totalTokens: 600, costUsd: 0 }],
          ["claude", { totalTokens: 700, costUsd: 1 }],
        ]),
      },
    ],
  ]);
  const result = buildChart(days, daily, "tokens", ["codex", "claude"], new Set());
  expect(result.paths.map((p) => p.provider)).toEqual(["claude", "codex"]);
  expect(result.columns.map((c) => c.total)).toEqual([1300, 0, 0]);
  expect(result.scale.max).toBeLessThan(1300);
  expect(result.paths.every((p) => !p.line.includes("NaN"))).toBeTruthy();
});
it("keeps a nullable price for blank cache fields and accepts explicit zero", () => {
  const form = usagePriceForm("m");
  form.inputCostPerMillionTokens = "2,50";
  form.outputCostPerMillionTokens = "1e1";
  form.cacheReadCostPerMillionTokens = "0";
  expect(parseUsagePriceForm(form)?.price).toEqual({
    inputCostPerMillionTokens: 2.5,
    outputCostPerMillionTokens: 10,
    cacheReadCostPerMillionTokens: 0,
  });
  for (const input of ["", "-1", "NaN", "1e999", "1e-999"]) {
    expect(parseUsagePriceForm({ ...form, inputCostPerMillionTokens: input })).toBeNull();
  }
});
it("offers refresh after a failed load and closes cleanly", () => {
  render(<UsageDashboard {...props} error="Read failed" />);
  expect(screen.getByRole("alert").textContent).toBe("Read failed");
  fireEvent.click(screen.getByRole("button", { name: "Refresh dashboard" }));
  expect(props.onRefresh).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(props.onClose).toHaveBeenCalledOnce();
});
