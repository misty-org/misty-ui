import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DeviceHub, type HubDevice } from "./DeviceHub";
import { DeviceSnapshot } from "./DeviceSnapshot";
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  if (typeof window.PointerEvent === "undefined")
    vi.stubGlobal("PointerEvent", MouseEvent);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const device: HubDevice = {
  key: "iphone",
  name: "iPhone",
  platform: "ios",
  physical: false,
  booted: true,
  detail: "iOS 18",
  status: "Running",
  canStart: false,
  touch: "points",
};
const controls = () => ({
  onAction: vi.fn(),
  onBack: vi.fn(),
  onDiscover: vi.fn(),
  onOpen: vi.fn(),
  onClear: vi.fn(),
});

it("groups platforms and sorts running devices first, with no implicit actions", () => {
  const props = controls();
  render(
    <DeviceHub
      {...props}
      devices={[
        { ...device, key: "android", name: "Android", platform: "android" },
        {
          ...device,
          key: "off",
          name: "A phone",
          booted: false,
          canStart: true,
          status: "Stopped",
        },
        device,
      ]}
    />,
  );
  expect(
    screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label"))
      .filter(
        (label) => label?.startsWith("Start") || label?.startsWith("Open"),
      ),
  ).toEqual(["Open iPhone", "Start A phone", "Open Android"]);
  expect(props.onAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Open iPhone" }));
  expect(props.onOpen).toHaveBeenCalledWith(device);
});
function picture() {
  const gesture = vi.fn();
  const view = render(
    <DeviceSnapshot
      source="data:image/png;base64,AQID"
      name="Test"
      onGesture={gesture}
    />,
  );
  const image = screen.getByAltText("Snapshot of Test") as HTMLImageElement;
  Object.defineProperties(image, {
    naturalWidth: { value: 401 },
    naturalHeight: { value: 801 },
    getBoundingClientRect: {
      value: () => ({ left: 10, top: 20, width: 100, height: 200 }),
    },
  });
  fireEvent.load(image);
  return { image, gesture, view };
}
it("converts T3's normalized frame positions to native display coordinates", () => {
  const { image, gesture } = picture();
  fireEvent.pointerDown(image, {
    pointerId: 5,
    button: 0,
    clientX: 60,
    clientY: 120,
  });
  fireEvent.pointerUp(image, { pointerId: 5, clientX: 60, clientY: 120 });
  expect(gesture).toHaveBeenCalledWith("tap", "200,400");
  fireEvent.pointerDown(image, {
    pointerId: 6,
    button: 0,
    clientX: 60,
    clientY: 120,
  });
  fireEvent.pointerUp(image, { pointerId: 6, clientX: -10, clientY: 500 });
  expect(gesture).toHaveBeenCalledWith(
    "swipe",
    expect.stringMatching(/^200,400,0,800,\d+$/),
  );
});
it("drops right clicks, cancellations, lost captures and disabled gestures", () => {
  const { image, gesture, view } = picture();
  fireEvent.pointerDown(image, {
    pointerId: 1,
    button: 2,
    clientX: 30,
    clientY: 45,
  });
  fireEvent.pointerUp(image, { pointerId: 1, clientX: 30, clientY: 45 });
  fireEvent.pointerDown(image, {
    pointerId: 2,
    button: 0,
    clientX: 30,
    clientY: 45,
  });
  fireEvent.pointerCancel(image, { pointerId: 2 });
  fireEvent.pointerUp(image, { pointerId: 2, clientX: 30, clientY: 45 });
  fireEvent.pointerDown(image, {
    pointerId: 3,
    button: 0,
    clientX: 30,
    clientY: 45,
  });
  fireEvent.lostPointerCapture(image, { pointerId: 3 });
  fireEvent.pointerUp(image, { pointerId: 3, clientX: 30, clientY: 45 });
  fireEvent.pointerDown(image, {
    pointerId: 4,
    button: 0,
    clientX: 30,
    clientY: 45,
  });
  view.rerender(
    <DeviceSnapshot source="data:image/png;base64,AQID" name="Test" />,
  );
  fireEvent.pointerUp(image, { pointerId: 4, clientX: 30, clientY: 45 });
  expect(gesture).not.toHaveBeenCalled();
});
