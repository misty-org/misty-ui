import { act, cleanup, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  useEdgePan,
  useLongPress,
  usePan,
  usePinch,
  type LongPressOptions,
  type PanOptions,
  type PinchOptions,
} from "./recognizers";
import { FormFactorProvider } from "../lib/FormFactor";
import type { DeviceFrame } from "../touch/device_frame";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

type PointerInit = {
  x: number;
  y: number;
  id?: number;
  primary?: boolean;
  type?: string;
};

function pointer(kind: string, target: EventTarget, init: PointerInit) {
  const event = new MouseEvent(kind, {
    bubbles: true,
    cancelable: true,
    clientX: init.x,
    clientY: init.y,
    button: 0,
  });
  Object.defineProperty(event, "pointerId", { value: init.id ?? 1 });
  Object.defineProperty(event, "pointerType", { value: init.type ?? "touch" });
  Object.defineProperty(event, "isPrimary", { value: init.primary ?? true });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

function drag(target: Element, points: Array<[number, number]>, id = 1) {
  const [first, ...rest] = points;
  pointer("pointerdown", target, { x: first[0], y: first[1], id });
  for (const [x, y] of rest) pointer("pointermove", target, { x, y, id });
  const last = points[points.length - 1];
  pointer("pointerup", target, { x: last[0], y: last[1], id });
}

function Pan(props: PanOptions) {
  const ref = useRef<HTMLDivElement>(null);
  usePan(ref, props);
  return <div ref={ref} data-testid="pan" />;
}

function RowInStack(props: { row: PanOptions; edge: PanOptions }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEdgePan(outer, props.edge);
  usePan(inner, props.row);
  return (
    <div ref={outer} data-testid="stack">
      <div ref={inner} data-testid="row" />
    </div>
  );
}

function Press(props: LongPressOptions) {
  const ref = useRef<HTMLDivElement>(null);
  useLongPress(ref, props);
  return <div ref={ref} data-testid="press" />;
}

function Pinch(props: PinchOptions) {
  const ref = useRef<HTMLDivElement>(null);
  usePinch(ref, props);
  return <div ref={ref} data-testid="pinch" />;
}

describe("usePan", () => {
  it("takes the touch only once the finger passes the slop on its own axis", () => {
    const onStart = vi.fn();
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const view = render(<Pan axis="x" onStart={onStart} onMove={onMove} onEnd={onEnd} />);
    const element = view.getByTestId("pan");
    expect(element.style.touchAction).toBe("pan-y pinch-zoom");
    pointer("pointerdown", element, { x: 100, y: 100 });
    pointer("pointermove", element, { x: 104, y: 101 });
    expect(onStart).not.toHaveBeenCalled();
    pointer("pointermove", element, { x: 120, y: 102 });
    expect(onStart).toHaveBeenCalledOnce();
    pointer("pointermove", element, { x: 150, y: 103 });
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ dx: 30 }));
    pointer("pointerup", element, { x: 150, y: 103 });
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ cancelled: false, dx: 30 }));
  });

  it("leaves a movement along the other axis to the page's scroll", () => {
    const onStart = vi.fn();
    const view = render(<Pan axis="x" onStart={onStart} />);
    drag(view.getByTestId("pan"), [
      [100, 100],
      [102, 130],
      [140, 160],
    ]);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("asks canStart once the axis settles", () => {
    const onStart = vi.fn();
    const view = render(<Pan axis="y" canStart={(info) => info.dy > 0} onStart={onStart} />);
    drag(view.getByTestId("pan"), [
      [10, 100],
      [10, 70],
    ]);
    expect(onStart).not.toHaveBeenCalled();
    drag(view.getByTestId("pan"), [
      [10, 100],
      [10, 130],
    ]);
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("swallows the click that follows a pan it won", () => {
    const click = vi.fn();
    const view = render(<Pan axis="x" />);
    const element = view.getByTestId("pan");
    element.addEventListener("click", click);
    drag(element, [
      [10, 10],
      [60, 10],
    ]);
    act(() => {
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    expect(click).not.toHaveBeenCalled();
    act(() => {
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    expect(click).toHaveBeenCalledOnce();
  });
});

describe("a row's swipe beside the stack's edge swipe", () => {
  function setup() {
    const row = vi.fn();
    const edge = vi.fn();
    const view = render(
      <RowInStack
        row={{
          axis: "x",
          name: "row",
          requireFail: ["edge-back"],
          onStart: row,
        }}
        edge={{ onStart: edge }}
      />,
    );
    const stack = view.getByTestId("stack");
    stack.getBoundingClientRect = () => new DOMRect(0, 0, 400, 800);
    return { row, edge, target: view.getByTestId("row") };
  }

  it("gives a rightward swipe from the edge to the stack", () => {
    const { row, edge, target } = setup();
    drag(target, [
      [4, 100],
      [40, 101],
    ]);
    expect(edge).toHaveBeenCalledOnce();
    expect(row).not.toHaveBeenCalled();
  });

  it("gives a leftward swipe from the edge to the row once the stack gives up", () => {
    const { row, edge, target } = setup();
    drag(target, [
      [20, 100],
      [0, 101],
    ]);
    expect(edge).not.toHaveBeenCalled();
    expect(row).toHaveBeenCalledOnce();
  });

  it("gives a swipe away from the edge to the row", () => {
    const { row, edge, target } = setup();
    drag(target, [
      [200, 100],
      [260, 101],
    ]);
    expect(edge).not.toHaveBeenCalled();
    expect(row).toHaveBeenCalledOnce();
  });
});

describe("useLongPress", () => {
  it("fires once the finger has rested long enough", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const view = render(<Press onLongPress={onLongPress} />);
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onLongPress).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(onLongPress).toHaveBeenCalledWith({ x: 50, y: 50 }, expect.anything());
    pointer("pointerup", element, { x: 50, y: 50 });
  });

  it("gives up when the finger moves first", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const view = render(<Press onLongPress={onLongPress} />);
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    pointer("pointermove", element, { x: 50, y: 80 });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    pointer("pointerup", element, { x: 50, y: 80 });
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("leaves a mouse to its right button", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const view = render(<Press onLongPress={onLongPress} />);
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50, type: "mouse" });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    pointer("pointerup", element, { x: 50, y: 50, type: "mouse" });
    expect(onLongPress).not.toHaveBeenCalled();
  });
});

describe("useLongPress on each platform", () => {
  afterEach(() => {
    delete window.__mistyFrame;
  });

  function onPlatform(platform: "ios" | "android", props: LongPressOptions) {
    return render(
      <FormFactorProvider value="touch" platform={platform} scope="local">
        <Press {...props} />
      </FormFactorProvider>,
    );
  }

  it("fires at 400ms on iOS, after a press-down cue at 150ms", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const onCue = vi.fn();
    const view = onPlatform("ios", { onLongPress, onCue });
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    act(() => {
      vi.advanceTimersByTime(149);
    });
    expect(onCue).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onCue).toHaveBeenLastCalledWith(true);
    act(() => {
      vi.advanceTimersByTime(249);
    });
    expect(onLongPress).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onLongPress).toHaveBeenCalledOnce();
    expect(onCue).toHaveBeenLastCalledWith(false);
    pointer("pointerup", element, { x: 50, y: 50 });
  });

  it("takes back its cue when the finger lifts early", () => {
    vi.useFakeTimers();
    const onCue = vi.fn();
    const view = onPlatform("ios", { onLongPress: () => {}, onCue });
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    pointer("pointerup", element, { x: 50, y: 50 });
    expect(onCue.mock.calls).toEqual([[true], [false]]);
  });

  it("fires on Android's own long press, and keeps the system's menu away", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const onCue = vi.fn();
    const view = onPlatform("android", { onLongPress, onCue });
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    const menu = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      element.dispatchEvent(menu);
    });
    expect(menu.defaultPrevented).toBe(true);
    expect(onLongPress).toHaveBeenCalledOnce();
    expect(onCue).not.toHaveBeenCalled();
    pointer("pointerup", element, { x: 50, y: 50 });
  });

  it("falls back on Android to the delay the shell reports", () => {
    vi.useFakeTimers();
    window.__mistyFrame = { seq: 1, longPressMs: 600 } as DeviceFrame;
    const onLongPress = vi.fn();
    const view = onPlatform("android", { onLongPress });
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    act(() => {
      vi.advanceTimersByTime(599);
    });
    expect(onLongPress).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onLongPress).toHaveBeenCalledOnce();
    pointer("pointerup", element, { x: 50, y: 50 });
  });

  it("keeps text selection off the element only while the press may become a long press", () => {
    vi.useFakeTimers();
    const view = onPlatform("ios", { onLongPress: () => {} });
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    expect(element.style.getPropertyValue("user-select")).toBe("none");
    const select = new Event("selectstart", {
      bubbles: true,
      cancelable: true,
    });
    element.dispatchEvent(select);
    expect(select.defaultPrevented).toBe(true);
    pointer("pointermove", element, { x: 50, y: 90 });
    expect(element.style.getPropertyValue("user-select")).toBe("");
    const later = new Event("selectstart", { bubbles: true, cancelable: true });
    element.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
    pointer("pointerup", element, { x: 50, y: 90 });
  });
});

describe("usePinch", () => {
  it("reports the scale since the second finger landed", () => {
    const onStart = vi.fn();
    const onChange = vi.fn();
    const onEnd = vi.fn();
    const view = render(<Pinch onStart={onStart} onChange={onChange} onEnd={onEnd} />);
    const element = view.getByTestId("pinch");
    pointer("pointerdown", element, { x: 100, y: 100, id: 1 });
    pointer("pointerdown", element, { x: 200, y: 100, id: 2, primary: false });
    expect(onStart).toHaveBeenCalledOnce();
    pointer("pointermove", element, { x: 300, y: 100, id: 2, primary: false });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ scale: 2, originX: 200, originY: 100 }),
    );
    pointer("pointerup", element, { x: 300, y: 100, id: 2, primary: false });
    expect(onEnd).toHaveBeenCalledOnce();
    pointer("pointerup", element, { x: 100, y: 100, id: 1 });
  });
});

describe("readying a gesture's haptic", () => {
  afterEach(() => {
    delete window.__mistyPrepareHaptics;
  });

  it("readies a pan's haptic as the finger lands, before it moves", () => {
    const prepare = vi.fn();
    window.__mistyPrepareHaptics = prepare;
    const view = render(<Pan axis="x" prepare="threshold" />);
    const element = view.getByTestId("pan");
    pointer("pointerdown", element, { x: 10, y: 10 });
    expect(prepare).toHaveBeenCalledWith("threshold");
    pointer("pointerup", element, { x: 10, y: 10 });
  });

  it("readies a long press's haptic as the finger lands", () => {
    vi.useFakeTimers();
    const prepare = vi.fn();
    window.__mistyPrepareHaptics = prepare;
    const view = render(<Press prepare="lift" onLongPress={() => {}} />);
    const element = view.getByTestId("press");
    pointer("pointerdown", element, { x: 50, y: 50 });
    expect(prepare).toHaveBeenCalledWith("lift");
    pointer("pointerup", element, { x: 50, y: 50 });
  });

  it("readies nothing without a haptic, or without the phone shell", () => {
    const prepare = vi.fn();
    window.__mistyPrepareHaptics = prepare;
    const view = render(<Pan axis="x" />);
    const element = view.getByTestId("pan");
    pointer("pointerdown", element, { x: 10, y: 10 });
    pointer("pointerup", element, { x: 10, y: 10 });
    expect(prepare).not.toHaveBeenCalled();
    delete window.__mistyPrepareHaptics;
    const other = render(<Press prepare="lift" onLongPress={() => {}} />);
    expect(() => pointer("pointerdown", other.getByTestId("press"), { x: 5, y: 5 })).not.toThrow();
    pointer("pointerup", other.getByTestId("press"), { x: 5, y: 5 });
  });
});
