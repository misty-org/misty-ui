import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DeviceHub, type DeviceHubProps, type HubDevice } from "./DeviceHub";
import { SimulatorPane } from "./SimulatorPane";

const selected: HubDevice = {
  name: "Pixel",
  key: "android",
  status: "Running",
  platform: "android",
  physical: false,
  touch: "pixels",
  detail: "Emulator",
  booted: true,
  canStart: false,
};
function setup() {
  let output!: (frame: VideoFrame) => void;
  let fallback!: () => void;
  const stop = vi.fn();
  const drawImage = vi.fn();
  const context = { drawImage };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  const props = {
    simulator: { workspaceName: "Mobile", active: true, onReturn: vi.fn() },
    selected,
    onAction: vi.fn(),
    onClear: vi.fn(),
    onDiscover: vi.fn(),
    onOpen: vi.fn(),
    onBack: vi.fn(),
    onStream: vi.fn<NonNullable<DeviceHubProps["onStream"]>>(
      (frame, failed) => {
        output = frame;
        fallback = failed;
        return stop;
      },
    ),
  };
  const view = render(<SimulatorPane {...props} />);
  expect(props.onStream).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Start preview" }));
  expect(props.onStream).toHaveBeenCalledOnce();
  const frame = { displayWidth: 101, displayHeight: 201 } as VideoFrame;
  act(() => output(frame));
  const surface = screen.getByRole("img", { name: "Preview of Pixel" });
  vi.spyOn(surface, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 100,
    height: 200,
  } as DOMRect);
  return { view, props, stop, output, fallback, drawImage, frame, surface };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("PointerEvent", MouseEvent);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("paints a single live canvas, suspends on pause and retains only the last frame", () => {
  const { props, output, stop, frame, surface, drawImage } = setup();
  const canvas = surface.querySelector("canvas")!;
  expect([canvas.width, canvas.height]).toEqual([101, 201]);
  act(() => output(frame));
  expect(drawImage).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Live")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Pause preview" }));
  act(() => output(frame));
  expect(stop).toHaveBeenCalledOnce();
  expect(drawImage).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Paused")).toBeTruthy();
  vi.advanceTimersByTime(4000);
  expect(props.onAction).not.toHaveBeenCalled();
});
it("coalesces a wheel burst and freezes the matching frame until release", () => {
  const { props, output, frame, surface, drawImage } = setup();
  const sample = { clientX: 50, clientY: 100, deltaY: 10, cancelable: true };
  expect(fireEvent.wheel(surface, { ...sample, ctrlKey: true })).toBe(true);
  expect(fireEvent.wheel(surface, sample)).toBe(false);
  fireEvent.wheel(surface, sample);
  act(() => output(frame));
  expect(drawImage).toHaveBeenCalledOnce();
  act(() => vi.advanceTimersByTime(79));
  expect(props.onAction).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith(
    selected,
    "swipe",
    "50,100,50,76,150",
  );
  act(() => output(frame));
  expect(drawImage).toHaveBeenCalledTimes(2);
});
it.each(["blur", "pause", "switch"])(
  "drops an incomplete wheel gesture on %s",
  (mode) => {
    const { props, view, surface, stop } = setup();
    fireEvent.wheel(surface, {
      clientX: 50,
      clientY: 100,
      deltaY: 4,
      deltaMode: 1,
    });
    if (mode === "blur") fireEvent.blur(window);
    if (mode === "pause")
      fireEvent.click(screen.getByRole("button", { name: "Pause preview" }));
    if (mode === "switch")
      view.rerender(
        <SimulatorPane {...props} selected={{ ...selected, key: "new" }} />,
      );
    act(() => vi.advanceTimersByTime(1000));
    expect(props.onAction).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledOnce();
  },
);
it("maps a held pointer to a bounded long press and discards cancelled presses", () => {
  const { props, surface } = setup();
  const event = (type: string, timeStamp: number) => {
    const e = new MouseEvent(type, {
      button: 0,
      clientX: 40,
      clientY: 80,
      bubbles: true,
    });
    Object.defineProperty(e, "timeStamp", { value: timeStamp });
    fireEvent(surface, e);
  };
  event("pointerdown", 0);
  event("pointercancel", 2000);
  expect(props.onAction).not.toHaveBeenCalled();
  event("pointerdown", 3000);
  event("pointerup", 11000);
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith(
    selected,
    "swipe",
    "40,80,40,80,5000",
  );
});
it("falls back to one still request before starting the slow refresh interval", () => {
  const { props, stop, fallback } = setup();
  act(() => fallback());
  expect(stop).toHaveBeenCalledOnce();
  expect(screen.queryByText("Live")).toBeNull();
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith(
    selected,
    "live_screenshot",
  );
  act(() => vi.advanceTimersByTime(499));
  expect(props.onAction).toHaveBeenCalledOnce();
});

it("keeps Settings snapshots alongside opt-in local preview and releases the viewer on return", () => {
  const stop = vi.fn();
  const props = {
    selected,
    previewTarget: true,
    onOpen: vi.fn(),
    onAction: vi.fn(),
    onClear: vi.fn(),
    onDiscover: vi.fn(),
    onBack: vi.fn(),
    onStream: vi.fn(() => stop),
  };
  const view = render(<DeviceHub {...props} />);
  const snapshot = screen.getByRole("button", {
    name: "Show snapshot",
  }) as HTMLButtonElement;
  expect(snapshot.disabled).toBe(false);
  expect(props.onStream).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Start preview" }));
  expect(props.onStream).toHaveBeenCalledOnce();
  expect(snapshot.disabled).toBe(true);
  view.rerender(<DeviceHub {...props} selected={undefined} />);
  expect(stop).toHaveBeenCalledOnce();
  expect(props.onAction).not.toHaveBeenCalled();
});

it("re-fits iOS frames after rotating without guessing display points for taps", () => {
  const onAction = vi.fn();
  const stop = vi.fn();
  let paint!: (frame: ImageBitmap) => void;
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  render(
    <SimulatorPane
      selected={{
        ...selected,
        name: "iPhone",
        platform: "ios",
        touch: "points",
        canNavigate: true,
      }}
      simulator={{ workspaceName: "Mobile", active: true, onReturn: vi.fn() }}
      onStream={(output) => {
        paint = output;
        return stop;
      }}
      onAction={onAction}
      onBack={vi.fn()}
      onDiscover={vi.fn()}
      onOpen={vi.fn()}
      onClear={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Start preview" }));
  act(() => paint({ width: 100, height: 200 } as ImageBitmap));
  const surface = screen.getByRole("img", { name: "Preview of iPhone" });
  expect(surface.querySelector("canvas")?.width).toBe(100);
  fireEvent.pointerDown(surface, { button: 0, clientX: 35, clientY: 60 });
  fireEvent.pointerUp(surface, { button: 0, clientX: 35, clientY: 60 });
  expect(onAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Rotate to landscape" }));
  expect(stop).not.toHaveBeenCalled();
  act(() => paint({ width: 200, height: 100 } as ImageBitmap));
  expect(surface.querySelector("canvas")?.width).toBe(200);
  expect(
    screen.getByRole("button", { name: "Rotate to portrait" }),
  ).toBeTruthy();
  expect(drawImage).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Pause preview" }));
  expect(stop).toHaveBeenCalledOnce();
});
