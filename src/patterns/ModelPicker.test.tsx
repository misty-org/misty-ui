import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ModelPicker, type ModelPickerModel, type ModelPickerProps } from "./ModelPicker";

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

afterEach(cleanup);

const models: ModelPickerModel[] = [
  { value: "opus", label: "Opus", detail: "Most capable", efforts: ["low", "high"] },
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
  it("lists the models with the current one checked and picks one at its remembered level", async () => {
    const { onPick } = picker();
    await openModels();
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["Opus", "Haiku", "Legacy"]);
    fireEvent.click(screen.getByRole("option", { name: /Haiku/ }));
    expect(onPick).toHaveBeenCalledWith("haiku", "");
    await waitFor(() => expect(screen.queryByPlaceholderText("Search models")).toBeNull());
  });

  it("narrows the list as you type, by name, detail or keyword", async () => {
    picker();
    const search = await openModels();
    fireEvent.change(search, { target: { value: "fast" } });
    await waitFor(() => expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Haiku"]));
    fireEvent.change(search, { target: { value: "zzzz" } });
    expect(await screen.findByText("No models match")).toBeTruthy();
  });

  it("says when the engine lists no models, and shows rows while they load", async () => {
    picker({ models: [] });
    await openModels();
    expect(screen.getByText("This engine doesn't list its models")).toBeTruthy();
    cleanup();
    picker({ models: undefined });
    await openModels();
    expect(screen.getByRole("status", { name: "Model" })).toBeTruthy();
  });

  it("picks how hard it thinks from its own menu", async () => {
    const { onEffort } = picker();
    const trigger = screen.getByRole("button", { name: /Reasoning effort/ });
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
    const menu = await screen.findByRole("menu");
    const high = within(menu).getByRole("menuitemradio", { name: /High/ });
    expect(high.getAttribute("aria-checked")).toBe("true");
    expect(high.textContent).toContain("Slower");
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: /Low/ }));
    expect(onEffort).toHaveBeenCalledWith("low");
  });

  it("hides the level for a model without levels and fits in icons", async () => {
    picker({ efforts: [], mode: "icon", tour: "composer" });
    expect(screen.queryByRole("button", { name: /Reasoning effort/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Model: Opus" })).toBeTruthy();
    cleanup();
    picker({ mode: "icon" });
    expect(screen.getByRole("button", { name: "Reasoning effort: High" })).toBeTruthy();
  });
});
