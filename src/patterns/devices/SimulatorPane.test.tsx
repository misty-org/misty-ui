import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { HubDevice } from "./DeviceHub";
import { SimulatorPane } from "./SimulatorPane";
import {
  fitDeviceFrameToPane,
  resolveDeviceFrameKind,
} from "./emulator-device-frame-layout";

afterEach(cleanup);
const sim: HubDevice = {
  key: "sim",
  name: "iPhone 16",
  platform: "ios",
  physical: false,
  booted: true,
  detail: "iOS 18.2",
  status: "Running",
  canStart: false,
  touch: "points",
};
const props = {
  simulator: { workspaceName: "Mobile", active: true, onReturn: vi.fn() },
  onAction: vi.fn(),
  onClear: vi.fn(),
  onDiscover: vi.fn(),
  onOpen: vi.fn(),
  onBack: vi.fn(),
};
it("groups current and recently opened simulators ahead of other stopped simulators, excluding physical devices", () => {
  const view = render(
    <SimulatorPane {...props} selected={sim} devices={[sim]} />,
  );
  const prior = { ...sim, booted: false, status: "Stopped", canStart: true };
  view.rerender(
    <SimulatorPane
      {...props}
      devices={[
        { ...prior, name: "iPad", key: "tab" },
        { ...prior, name: "Phone", key: "physical", physical: true },
        {
          ...prior,
          key: "other",
          name: "Old",
          canStart: false,
          status: "Offline",
        },
        prior,
      ]}
    />,
  );
  expect(screen.queryByText("Phone")).toBeNull();
  expect(screen.getByText("Unavailable")).toBeTruthy();
  expect(
    screen
      .getAllByRole("button", { name: /^Start / })
      .map((b) => b.getAttribute("aria-label")),
  ).toEqual(["Start iPhone 16", "Start iPad"]);
  fireEvent.change(screen.getByLabelText("Search simulators"), {
    target: { value: "iPad" },
  });
  expect(screen.queryByText("iPhone 16")).toBeNull();
  expect(props.onAction).not.toHaveBeenCalled();
});
it("fits Orca's portrait, landscape and tablet frames into narrow panes", () => {
  expect(resolveDeviceFrameKind("iPad Pro", 0.5)).toBe("tablet");
  expect(resolveDeviceFrameKind("iPhone", 1.2)).toBe("phone");
  for (const ratio of [9 / 19, 19 / 9, 4 / 3, 3 / 4]) {
    for (const pane of [
      { width: 180, height: 560 },
      { width: 700, height: 310 },
    ]) {
      const fit = fitDeviceFrameToPane(
        pane,
        ratio,
        resolveDeviceFrameKind(undefined, ratio),
      )!;
      expect(fit.width).toBeLessThanOrEqual(pane.width);
      expect(fit.height).toBeLessThanOrEqual(pane.height);
      expect(
        (fit.shellWidth - 2 * fit.bezel) / (fit.shellHeight - 2 * fit.bezel),
      ).toBeCloseTo(ratio);
    }
  }
});
it("holds preview between pointer down and release for a single accurate pixel gesture", () => {
  vi.useFakeTimers();
  vi.stubGlobal("PointerEvent", MouseEvent);
  try {
    const player = {
      ...props,
      onAction: vi.fn(),
      onCancelFrame: vi.fn(),
      selected: {
        ...sim,
        touch: "pixels" as const,
        platform: "android" as const,
      },
      snapshot: { source: "data:image/png;base64,AQID", generation: 1 },
    };
    render(<SimulatorPane {...player} />);
    const image = screen.getByAltText("Snapshot of iPhone 16");
    Object.defineProperties(image, {
      naturalWidth: { value: 101 },
      naturalHeight: { value: 201 },
    });
    vi.spyOn(image, "getBoundingClientRect").mockReturnValue({
      width: 100,
      height: 200,
      left: 0,
      top: 0,
    } as DOMRect);
    fireEvent.load(image);
    fireEvent.click(screen.getByRole("button", { name: "Start preview" }));
    fireEvent.pointerDown(image, { button: 0, clientX: 10, clientY: 20 });
    expect(player.onCancelFrame).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1500);
    expect(player.onAction).toHaveBeenCalledOnce();
    fireEvent.pointerUp(image, { button: 0, clientX: 10, clientY: 20 });
    expect(player.onAction).toHaveBeenLastCalledWith(
      player.selected,
      "tap",
      "10,20",
    );
    vi.advanceTimersByTime(500);
    expect(player.onAction).toHaveBeenLastCalledWith(
      player.selected,
      "live_screenshot",
    );
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
