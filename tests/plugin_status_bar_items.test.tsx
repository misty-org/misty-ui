import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  PluginStatusBarItems,
  type PluginStatusBarItem,
  type PluginStatusContribution,
} from "../src/patterns/plugin_status/PluginStatusBarItems";

afterEach(cleanup);
const plugin = (items: PluginStatusBarItem[]): PluginStatusContribution => ({
  id: "test",
  name: "Example",
  items,
});

it("defaults to the right and applies the eight-item limit before filtering edges", () => {
  const contribution = plugin([
    { id: "one", text: "Left", alignment: "left" },
    ...Array.from({ length: 8 }, (_, i) => ({ id: "item-" + i, text: "Item " + i })),
  ]);
  const { rerender } = render(<PluginStatusBarItems contributions={[contribution]} />);
  expect(screen.getAllByRole("img")).toHaveLength(7);
  expect(screen.queryByText("Item 7")).toBeNull();
  expect(screen.queryByText("Left")).toBeNull();
  rerender(<PluginStatusBarItems alignment="left" contributions={[contribution]} />);
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByText("Left")).toBeTruthy();
});

it("skips disabled plugins, invisible, empty, duplicate and reserved entries", () => {
  render(
    <PluginStatusBarItems
      contributions={[
        { ...plugin([{ id: "bad", text: "off" }]), enabled: false },
        plugin([
          { id: "hidden", visible: false, text: "hidden" },
          { id: "empty", text: "\u202e" },
          { id: "constructor", text: "forbidden" },
          { id: "ready", icon: "check", tone: "success" },
          { id: "ready", text: "duplicate" },
        ]),
      ]}
    />,
  );
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByRole("img", { name: "Example" }).dataset.tone).toBe("success");
});

it("strips controls, bounds labels and tooltips and falls back for unknown glyphs and tones", () => {
  const item = {
    id: "safe",
    text: "Hello\n\u202Eworld\u200B" + "a".repeat(100),
    tooltip: "z".repeat(400),
    icon: "__proto__",
    tone: "constructor",
  } as unknown as PluginStatusBarItem;
  render(<PluginStatusBarItems contributions={[plugin([item])]} />);
  const status = screen.getByRole("img");
  expect(status.textContent).toMatch(/^Hello world/);
  expect(status.textContent).toHaveLength(62);
  expect(status.getAttribute("aria-label")?.split(", ")[1]).toHaveLength(256);
  expect(status.dataset.tone).toBe("neutral");
  expect(status.querySelector("svg")).toBeTruthy();
  expect(status.querySelector("img")).toBeNull();
});

it("does not run unavailable commands and resolves trusted commands from the latest props", async () => {
  const run = vi.fn().mockRejectedValue(new Error("private diagnostic"));
  const entries = [{ id: "run", text: "Run", command: "build.run" }];
  const commands = new Map([["build.run", run]]);
  const { rerender } = render(<PluginStatusBarItems contributions={[plugin(entries)]} />);
  expect(screen.getByRole("button").getAttribute("aria-disabled")).toBe("true");
  rerender(
    <PluginStatusBarItems
      contributions={[plugin([{ ...entries[0], disabledReason: "No project" }])]}
      commands={commands}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /No project/ }));
  expect(run).not.toHaveBeenCalled();
  rerender(<PluginStatusBarItems contributions={[plugin(entries)]} commands={commands} />);
  fireEvent.click(screen.getByRole("button"));
  expect(run).toHaveBeenCalledOnce();
  expect(await screen.findByRole("button", { name: /Command failed/ })).toBeTruthy();
  expect(document.body.textContent).not.toContain("private diagnostic");
});
