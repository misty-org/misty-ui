import { useState } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  StatusBarUsageArea,
  type UsageDisplay,
  type UsageProvider,
} from "../src/patterns/usage/StatusBarUsageArea";
import {
  chooseUsageRowLayout,
  type UsageRowWidths,
} from "../src/patterns/usage/status_bar_usage_collapse";
import { percentage, rosterRows } from "../src/patterns/usage/usage_model";

afterEach(cleanup);

const providers: UsageProvider[] = [
  {
    id: "claude",
    label: "Claude Code",
    icon: <span aria-hidden>C</span>,
    windows: [{ id: "session", label: "5-hour", usedPercent: 20.5 }],
  },
  {
    id: "codex",
    label: "Codex",
    icon: <span aria-hidden>X</span>,
    windows: [
      {
        id: "week",
        label: "Weekly",
        usedPercent: 94,
        resetsAt: Date.now() + 120_000,
      },
    ],
    plan: "Pro",
  },
];

function Usage({ refresh = vi.fn(), manage = vi.fn() }) {
  const [display, setDisplay] = useState<UsageDisplay>("used");
  const [hidden, setHidden] = useState<string[]>([]);
  return (
    <StatusBarUsageArea
      providers={providers}
      display={display}
      onDisplayChange={setDisplay}
      hidden={hidden}
      onHiddenChange={setHidden}
      onRefresh={refresh}
      onManage={manage}
    />
  );
}

it("opens the worst-first roster, changes units and keeps hidden providers recoverable", async () => {
  const refresh = vi.fn();
  const manage = vi.fn();
  render(<Usage refresh={refresh} manage={manage} />);
  const trigger = screen.getByRole("button", {
    name: "Usage, Codex 94% used, Claude Code 21% used",
  });
  fireEvent.click(trigger);
  const panel = within(await screen.findByRole("dialog", { name: "Usage" }));
  fireEvent.click(panel.getByRole("radio", { name: "Remaining" }));
  expect(trigger.getAttribute("aria-label")).toBe(
    "Usage, Codex 6% remaining, Claude Code 79% remaining",
  );
  const showCodex = panel.getByRole("switch", { name: /Show Codex/ });
  fireEvent.click(showCodex);
  expect(trigger.getAttribute("aria-label")).toBe(
    "Usage, Claude Code 79% remaining",
  );
  expect(showCodex.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(panel.getByRole("switch", { name: /Show Claude/ }));
  expect(trigger.getAttribute("aria-label")).toBe("Usage");
  fireEvent.click(showCodex);
  expect(trigger.getAttribute("aria-label")).toBe("Usage, Codex 6% remaining");
  fireEvent.click(panel.getByRole("button", { name: "Refresh usage" }));
  expect(refresh).toHaveBeenCalledOnce();
  fireEvent.click(panel.getByRole("button", { name: "Manage CLIs" }));
  expect(manage).toHaveBeenCalledOnce();
});

it("opens provider details from a chip and returns to the roster", async () => {
  render(<Usage />);
  const trigger = screen.getByRole("button", { name: /^Usage/ });
  fireEvent.click(within(trigger).getByText("94%"));
  const panel = within(await screen.findByRole("dialog"));
  expect(panel.getByText("Pro")).toBeTruthy();
  expect(panel.getByText(/Resets in/)).toBeTruthy();
  expect(
    panel
      .getByRole("meter", { name: "Codex Weekly used" })
      .getAttribute("aria-valuenow"),
  ).toBe("94");
  fireEvent.click(panel.getByRole("button", { name: "All providers" }));
  expect(panel.getAllByRole("switch")).toHaveLength(2);
});

it("keeps the roster available when reading fails and doesn't invent a percentage", async () => {
  render(
    <StatusBarUsageArea
      providers={[{ ...providers[0], windows: [] }]}
      display="remaining"
      hidden={[]}
      onDisplayChange={vi.fn()}
      onHiddenChange={vi.fn()}
      onRefresh={vi.fn()}
      error="Local reports unavailable"
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Usage, Local reports unavailable" }),
  );
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Local reports unavailable",
  );
  expect(screen.queryByRole("meter")).toBeNull();
});

it("excludes expired and invalid windows, and rounds before taking the complement", () => {
  const [row] = rosterRows(
    [
      {
        ...providers[0],
        windows: [
          { id: "1", label: "Weekly", usedPercent: Number.NaN },
          { id: "2", label: "Session", usedPercent: 98, resetsAt: 1000 },
        ],
      },
    ],
    1000,
  );
  expect(row.windows).toEqual([]);
  expect(row.expired).toBe(true);
  expect(percentage(20.5, "remaining")).toBe(79);
  expect(percentage(120, "used")).toBe(100);
  expect(percentage(Number.NaN, "remaining")).toBe(0);
});

it("steps down to one window, preserves urgent providers and finally folds everything", () => {
  const widths: UsageRowWidths = {
    available: 0,
    chipGap: 4,
    unitLabelWidth: 30,
    moreChipWidth: 15,
    chips: { claude: [100, 75, 50], codex: [100, 75, 50] },
  };
  const layout = (available: number) =>
    chooseUsageRowLayout({ ...widths, available }, [
      { provider: "claude", urgent: false, percentage: [true, true, true] },
      { provider: "codex", urgent: true, percentage: [true, true, true] },
    ]);
  expect(layout(260)).toEqual({ level: 0, collapsed: [] });
  expect(layout(200)).toEqual({ level: 1, collapsed: [] });
  expect(layout(160)).toEqual({ level: 2, collapsed: [] });
  expect(layout(120)).toEqual({ level: 2, collapsed: ["claude"] });
  expect(layout(44)).toEqual({ level: 2, collapsed: ["claude", "codex"] });
});

it("shows provider readings, credits and missing states without inventing values", () => {
  const props = {
    providers: [
      { ...providers[1], creditsLabel: "240 credits" },
      { ...providers[0], windows: [] },
      { id: "grok", label: "Grok", icon: "G", windows: [], error: "Offline" },
    ],
    hidden: [],
    display: "used" as const,
    onDisplayChange: vi.fn(),
    onHiddenChange: vi.fn(),
    onRefresh: vi.fn(),
  };
  const { rerender } = render(<StatusBarUsageArea {...props} />);
  const trigger = screen.getByRole("button", { name: /^Usage/ });
  expect(within(trigger).getByText("Used")).toBeTruthy();
  expect(within(trigger).getByText("240 credits")).toBeTruthy();
  expect(within(trigger).getByText("94%")).toBeTruthy();
  expect(
    within(trigger)
      .getByText("--")
      .closest("[data-provider]")
      ?.getAttribute("data-provider"),
  ).toBe("claude");
  expect(trigger.querySelector('[data-provider="grok"] svg')).toBeTruthy();
  expect(within(trigger).queryByRole("meter")).toBeNull();
  rerender(<StatusBarUsageArea {...props} showMeters />);
  expect(
    within(trigger).getByRole("meter", { name: "Codex Weekly used" }),
  ).toBeTruthy();
});
