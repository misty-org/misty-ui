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
} from "../desktop/src/patterns/usage/StatusBarUsageArea";
import {
  chooseUsageRowLayout,
  type UsageRowWidths,
} from "../desktop/src/patterns/usage/statusBarUsageCollapse";
import { percentage, rosterRows } from "@misty-ui/shared/patterns/usage/usageModel";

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

function Usage({
  list = providers,
  refresh = vi.fn(),
  manage = vi.fn(),
}: {
  list?: UsageProvider[];
  refresh?: () => void;
  manage?: () => void;
}) {
  const [display, setDisplay] = useState<UsageDisplay>("used");
  const [hidden, setHidden] = useState<string[]>([]);
  return (
    <StatusBarUsageArea
      providers={list}
      display={display}
      onDisplayChange={setDisplay}
      hidden={hidden}
      onHiddenChange={setHidden}
      onRefresh={refresh}
      onManage={manage}
    />
  );
}

/** An agent's own button in the bar; the panel lists every agent, hidden or not. */
const inBar = (id: string) => document.querySelector(`[data-provider="${id}"]`);

it("renders separated per-agent buttons, switches units and keeps hidden providers recoverable", async () => {
  const refresh = vi.fn();
  const manage = vi.fn();
  render(<Usage refresh={refresh} manage={manage} />);
  const codex = screen.getByRole("button", { name: "Codex, 94% used" });
  const claude = screen.getByRole("button", { name: "Claude Code, 21% used" });
  expect(codex.getAttribute("data-provider")).toBe("codex");
  expect(claude.getAttribute("data-provider")).toBe("claude");

  fireEvent.click(codex);
  const panel = within(await screen.findByRole("dialog", { name: "Usage" }));
  fireEvent.click(panel.getByRole("radio", { name: "Remaining" }));
  expect(
    screen.getByRole("button", { name: "Codex, 6% remaining" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Claude Code, 79% remaining" }),
  ).toBeTruthy();

  fireEvent.click(panel.getByRole("button", { name: "All agents" }));
  const showCodex = panel.getByRole("switch", { name: /Show Codex/ });
  fireEvent.click(showCodex);
  expect(inBar("codex")).toBeNull();
  expect(showCodex.getAttribute("aria-checked")).toBe("false");

  fireEvent.click(panel.getByRole("switch", { name: /Show Claude/ }));
  expect(screen.getByRole("button", { name: "Usage" })).toBeTruthy();

  fireEvent.click(showCodex);
  expect(inBar("codex")?.getAttribute("aria-label")).toBe("Codex, 6% remaining");

  fireEvent.click(panel.getByRole("button", { name: "Refresh usage" }));
  expect(refresh).toHaveBeenCalledOnce();
  fireEvent.click(panel.getByRole("button", { name: "Manage CLIs" }));
  expect(manage).toHaveBeenCalledOnce();
});

it("opens provider details from a chip, switches via the agent rail and returns to All agents", async () => {
  render(<Usage />);
  fireEvent.click(screen.getByRole("button", { name: "Codex, 94% used" }));
  const panel = within(await screen.findByRole("dialog"));
  expect(panel.getByText("Pro")).toBeTruthy();
  expect(panel.getAllByText(/Resets in/).length).toBeGreaterThan(0);
  expect(
    panel
      .getByRole("meter", { name: "Codex Weekly used" })
      .getAttribute("aria-valuenow"),
  ).toBe("94");

  fireEvent.click(panel.getByRole("button", { name: "Claude Code" }));
  expect(
    panel
      .getByRole("meter", { name: "Claude Code 5-hour used" })
      .getAttribute("aria-valuenow"),
  ).toBe("21");

  fireEvent.click(panel.getByRole("button", { name: "All agents" }));
  expect(panel.getAllByRole("switch")).toHaveLength(2);
});

it("shows at most four separated agent buttons and adds a more icon when more than four agents exist", async () => {
  const fiveProviders: UsageProvider[] = [
    ...providers,
    {
      id: "agy",
      label: "Antigravity",
      icon: <span aria-hidden>A</span>,
      windows: [{ id: "w", label: "Weekly", usedPercent: 52 }],
    },
    {
      id: "grok",
      label: "Grok",
      icon: <span aria-hidden>G</span>,
      windows: [{ id: "w", label: "Weekly", usedPercent: 12 }],
    },
    {
      id: "gemini",
      label: "Gemini CLI",
      icon: <span aria-hidden>M</span>,
      windows: [{ id: "d", label: "Daily", usedPercent: 4 }],
    },
  ];
  render(<Usage list={fiveProviders} />);
  const group = screen.getByRole("group", { name: "Agent usage" });
  expect(group.querySelectorAll("[data-usage-chip]")).toHaveLength(4);
  expect(screen.queryByRole("button", { name: /^Gemini CLI,/ })).toBeNull();

  const more = screen.getByRole("button", { name: "1 more agent" });
  fireEvent.click(more);
  const panel = within(await screen.findByRole("dialog", { name: "Usage" }));
  expect(panel.getByRole("button", { name: "Gemini CLI" })).toBeTruthy();
  expect(panel.getAllByRole("switch")).toHaveLength(5);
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
    screen.getByRole("button", { name: "Local reports unavailable" }),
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

it("caps at four, steps down detail, preserves urgent providers and folds overflow into more", () => {
  const widths: UsageRowWidths = {
    available: 0,
    chipGap: 4,
    moreChipWidth: 24,
    chips: {
      claude: [100, 75, 50],
      codex: [100, 75, 50],
      agy: [100, 75, 50],
      grok: [100, 75, 50],
      gemini: [100, 75, 50],
    },
  };
  const layout = (available: number) =>
    chooseUsageRowLayout({ ...widths, available }, [
      { provider: "claude", urgent: false, percentage: [true, true, true] },
      { provider: "codex", urgent: true, percentage: [true, true, true] },
    ]);
  expect(layout(240)).toEqual({ level: 0, collapsed: [] });
  expect(layout(180)).toEqual({ level: 1, collapsed: [] });
  expect(layout(130)).toEqual({ level: 2, collapsed: [] });
  expect(layout(96)).toEqual({ level: 2, collapsed: ["claude"] });
  expect(layout(40)).toEqual({ level: 2, collapsed: ["claude", "codex"] });

  const capped = chooseUsageRowLayout({ ...widths, available: 600 }, [
    { provider: "claude", urgent: false, percentage: [true, true, true] },
    { provider: "codex", urgent: false, percentage: [true, true, true] },
    { provider: "agy", urgent: false, percentage: [true, true, true] },
    { provider: "grok", urgent: false, percentage: [true, true, true] },
    { provider: "gemini", urgent: true, percentage: [true, true, true] },
  ]);
  expect(capped).toEqual({ level: 0, collapsed: ["grok"] });
});

it("shows separated provider readings, credits and missing states without inventing values", () => {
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
  const codex = screen.getByRole("button", {
    name: "Codex, 94% used, 240 credits",
  });
  const claude = screen.getByRole("button", {
    name: "Claude Code, no usage data",
  });
  const grok = screen.getByRole("button", { name: "Grok, unavailable" });
  expect(within(codex).getByText("240 credits")).toBeTruthy();
  expect(within(codex).getByText("94%")).toBeTruthy();
  expect(within(claude).getByText("--")).toBeTruthy();
  expect(grok.querySelector("svg")).toBeTruthy();
  expect(within(codex).queryByRole("meter")).toBeNull();
  rerender(<StatusBarUsageArea {...props} showMeters />);
  expect(
    within(codex).getByRole("meter", { name: "Codex Weekly used" }),
  ).toBeTruthy();
});
