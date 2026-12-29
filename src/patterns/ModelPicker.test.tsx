import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ModelPicker,
  type ModelPickerModel,
  type ModelPickerProps,
} from "./ModelPicker";

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

afterEach(cleanup);

const models: ModelPickerModel[] = [
  {
    value: "opus",
    label: "Opus",
    detail: "Most capable",
    efforts: ["low", "high"],
  },
  { value: "haiku", label: "Haiku", efforts: [], keywords: ["fast"] },
  { value: "legacy", label: "Legacy", efforts: [], section: "more" },
];

function picker(props: Partial<ModelPickerProps> = {}) {
  const onPick = vi.fn();
  const onEffort = vi.fn();
  render(
    <ModelPicker
      label="Model"
      models={models}
      value="opus"
      shown="Opus"
      effort="high"
      efforts={["low", "high"]}
      effortFor={(value) => (value === "opus" ? "high" : "")}
      effortLabel={(level) => level[0]!.toUpperCase() + level.slice(1)}
      effortNote={(level) => (level === "high" ? "Slower" : undefined)}
      onPick={onPick}
      onEffort={onEffort}
      {...props}
    />,
  );
  return { onPick, onEffort };
}

const openModels = async (name: RegExp | string = /Model/) => {
  fireEvent.click(screen.getAllByRole("button", { name })[0]!);
  return screen.findByPlaceholderText("Search models");
};

describe("ModelPicker", () => {
  it("routes numbered comparison picks through the current visible options and releases the open list", async () => {
    let choose: ((slot: number) => void) | undefined;
    const toggle = vi.fn();
    const { onPick } = picker({
      comparisonOnly: true,
      onToggleModel: toggle,
      registerShortcuts(_root, select) {
        choose = select;
        return () => {
          if (choose === select) choose = undefined;
        };
      },
    });
    const search = await openModels();
    fireEvent.change(search, { target: { value: "fast" } });
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
    act(() => {
      choose?.(1);
      choose?.(0);
    });
    expect(toggle).toHaveBeenCalledExactlyOnceWith("haiku");
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.keyDown(search, { key: "Escape" });
    await waitFor(() => expect(choose).toBeUndefined());
  });

  it("toggles multiple models by Shift-click and Shift+Enter and keeps plain clicks single", async () => {
    const toggle = vi.fn();
    const { onPick } = picker({
      selectedModels: ["opus", "haiku"],
      onToggleModel: toggle,
    });
    const search = await openModels();
    const haiku = screen.getByRole("option", { name: /Haiku/ });
    expect(haiku.getAttribute("data-checked")).toBe("true");
    fireEvent.click(haiku, { shiftKey: true });
    expect(toggle).toHaveBeenCalledWith("haiku");
    fireEvent.keyDown(search, { key: "Enter", shiftKey: true });
    expect(toggle).toHaveBeenCalledTimes(2);
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(haiku);
    expect(onPick).toHaveBeenCalledWith("haiku", "");
  });
  it("lists the models with the current one checked and picks one at its remembered level", async () => {
    const { onPick } = picker();
    await openModels();
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Opus",
      "Haiku",
      "Legacy",
    ]);
    fireEvent.click(screen.getByRole("option", { name: /Haiku/ }));
    expect(onPick).toHaveBeenCalledWith("haiku", "");
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("Search models")).toBeNull(),
    );
  });

  it("narrows the list as you type, by name, detail or keyword", async () => {
    picker();
    const search = await openModels();
    fireEvent.change(search, { target: { value: "fast" } });
    await waitFor(() =>
      expect(
        screen.getAllByRole("option").map((option) => option.textContent),
      ).toEqual(["Haiku"]),
    );
    fireEvent.change(search, { target: { value: "zzzz" } });
    expect(await screen.findByText("No models match")).toBeTruthy();
  });

  it("says when the engine lists no models, and shows rows while they load", async () => {
    picker({ models: [] });
    await openModels();
    expect(
      screen.getByText("This engine doesn't list its models"),
    ).toBeTruthy();
    cleanup();
    picker({ models: undefined });
    await openModels();
    expect(screen.getByRole("status", { name: "Model" })).toBeTruthy();
  });

  it("sets how hard it thinks with the slider at its foot", async () => {
    const { onEffort } = picker();
    await openModels();
    const slider = screen.getByRole("slider", { name: "Reasoning effort" });
    expect(slider.getAttribute("aria-valuetext")).toBe("High, Slower");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(onEffort).toHaveBeenCalledWith("low");
  });

  it("switches the faster speed at its foot", async () => {
    const onChange = vi.fn();
    picker({ speed: { label: "Fast", on: false, onChange } });
    await openModels();
    fireEvent.click(screen.getByRole("button", { name: "Fast" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("names the model and its level on one button, also as an icon", () => {
    picker({ efforts: [], mode: "icon" });
    expect(screen.getByRole("button", { name: "Model: Opus" })).toBeTruthy();
    cleanup();
    picker({ mode: "icon" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Model: Opus, High" }),
    ).toBeTruthy();
  });

  it("opens on the current agent's models, shows another's from the rail, and searches them all", async () => {
    const { onPick } = picker({
      value: "a/oak",
      agents: [
        { value: "a", label: "Codex", icon: <i /> },
        { value: "b", label: "Claude Code", icon: <i /> },
      ],
      models: [
        { value: "a/oak", label: "Oak", provider: "Codex", efforts: [] },
        { value: "b/ash", label: "Ash", provider: "Claude Code", efforts: [] },
      ],
    });
    const search = await openModels();
    const names = () =>
      screen.getAllByRole("option").map((option) => option.textContent);
    expect(names()).toEqual(["Oak"]);
    fireEvent.click(screen.getByRole("button", { name: "Claude Code" }));
    await waitFor(() => expect(names()).toEqual(["Ash"]));
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(search, { target: { value: "oak" } });
    await waitFor(() => expect(names()).toEqual(["OakCodex"]));
  });
});

it("retains both provider instances in a comparison-only picker without changing the single pick", async () => {
  const onToggleModel = vi.fn();
  const { onPick } = picker({
    comparisonOnly: true,
    selectedModels: ["cli-a"],
    onToggleModel,
    models: [
      { value: "cli-a", label: "First / One", efforts: [] },
      { value: "cli-b", label: "Second / One", efforts: [] },
    ],
  });
  const search = await openModels();
  fireEvent.click(screen.getByRole("option", { name: /Second/ }));
  expect(onToggleModel).toHaveBeenCalledExactlyOnceWith("cli-b");
  fireEvent.keyDown(search, { key: "ArrowUp" });
  fireEvent.keyDown(search, { key: "Enter" });
  expect(onToggleModel).toHaveBeenCalledTimes(2);
  expect(onPick).not.toHaveBeenCalled();
});

it("filters by provider, clears a stale search and preserves explicit comparison keys", async () => {
  const toggle = vi.fn();
  const { onPick } = picker({
    comparisonOnly: true,
    models: [
      { value: "agent1/x", label: "Oak", provider: "Codex", efforts: [] },
      { value: "agent2/x", label: "Ash", provider: "Claude Code", efforts: [] },
    ],
    onToggleModel: toggle,
  });
  const search = await openModels();
  fireEvent.change(search, { target: { value: "Oak" } });
  fireEvent.click(screen.getByRole("radio", { name: "Claude Code" }));
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
  expect((search as HTMLInputElement).value).toBe("");
  expect(toggle).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("option", { name: /Ash/ }));
  expect(toggle).toHaveBeenCalledExactlyOnceWith("agent2/x");
  expect(onPick).not.toHaveBeenCalled();
});

it("steps one level at a time and wraps only within this model's offered efforts", () => {
  let control:
    | Parameters<NonNullable<ModelPickerProps["registerControls"]>>[1]
    | undefined;
  const { onEffort } = picker({
    efforts: ["low", "medium", "high"],
    registerControls(_element, methods) {
      control = methods;
      return () => {
        control = undefined;
      };
    },
  });
  expect(control?.stepEffort(1)).toBe(true);
  expect(control?.stepEffort(-1)).toBe(true);
  expect(onEffort.mock.calls).toEqual([["low"], ["medium"]]);
  cleanup();
  expect(control).toBeUndefined();
});
