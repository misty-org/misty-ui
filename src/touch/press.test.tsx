import { act, cleanup, render } from "@testing-library/react";
import { useRef, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePan } from "../gestures/recognizers";
import { FormFactorProvider, type TouchPlatform } from "../lib/FormFactor";
import { holdPressed, pressDelay, usePressFeedback, type PressKind } from "./press";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function pointer(kind: string, target: EventTarget, x = 10, y = 10, type = "touch") {
  const event = new MouseEvent(kind, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
  });
  Object.defineProperty(event, "pointerId", { value: 1 });
  Object.defineProperty(event, "pointerType", { value: type });
  Object.defineProperty(event, "isPrimary", { value: true });
  act(() => {
    target.dispatchEvent(event);
  });
}

function Row({
  kind = "row",
  inScroller = false,
  pan = false,
  children,
}: {
  kind?: PressKind;
  inScroller?: boolean;
  pan?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  usePressFeedback(ref, { kind, inScroller });
  usePan(ref, { axis: "x", enabled: pan });
  return (
    <div ref={ref} data-testid="row">
      <span data-testid="label">Notes</span>
      {children}
    </div>
  );
}

function Inner() {
  const ref = useRef<HTMLSpanElement>(null);
  usePressFeedback(ref, { kind: "control", inScroller: false });
  return <span ref={ref} data-testid="inner" />;
}

function sized(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40, x: 0, y: 0 }) as DOMRect;
  return element;
}

function touch(node: ReactNode, platform: TouchPlatform = "ios") {
  return render(
    <FormFactorProvider value="touch" platform={platform} scope="local">
      {node}
    </FormFactorProvider>,
  );
}

describe("press feedback", () => {
  it("marks the element with its kind on touch only", () => {
    const view = touch(<Row kind="control" />);
    expect(view.getByTestId("row").getAttribute("data-press")).toBe("control");
    cleanup();
    const desktop = render(<Row />);
    expect(desktop.getByTestId("row").hasAttribute("data-press")).toBe(false);
    pointer("pointerdown", desktop.getByTestId("label"));
    expect(desktop.getByTestId("row").hasAttribute("data-pressed")).toBe(false);
  });

  it("presses at once outside a scroller and lets go as the finger lifts", () => {
    const view = touch(<Row />);
    const row = view.getByTestId("row");
    pointer("pointerdown", view.getByTestId("label"));
    expect(row.hasAttribute("data-pressed")).toBe(true);
    pointer("pointerup", view.getByTestId("label"));
    expect(row.hasAttribute("data-pressed")).toBe(false);
  });

  it("waits 100ms inside a scroller before it shows", () => {
    vi.useFakeTimers();
    const view = touch(<Row inScroller />);
    const row = view.getByTestId("row");
    pointer("pointerdown", view.getByTestId("label"));
    expect(row.hasAttribute("data-pressed")).toBe(false);
    act(() => {
      vi.advanceTimersByTime(pressDelay - 1);
    });
    expect(row.hasAttribute("data-pressed")).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(pressDelay).toBe(100);
    expect(row.hasAttribute("data-pressed")).toBe(true);
    pointer("pointercancel", window);
    expect(row.hasAttribute("data-pressed")).toBe(false);
  });

  it("never shows when a scroll cancels the press before the delay", () => {
    vi.useFakeTimers();
    const view = touch(<Row inScroller />);
    const row = view.getByTestId("row");
    pointer("pointerdown", view.getByTestId("label"));
    pointer("pointercancel", window);
    act(() => {
      vi.advanceTimersByTime(pressDelay * 2);
    });
    expect(row.hasAttribute("data-pressed")).toBe(false);
  });

  it("flashes a quick tap inside a scroller, then lets go", () => {
    vi.useFakeTimers();
    const view = touch(<Row inScroller />);
    const row = view.getByTestId("row");
    pointer("pointerdown", view.getByTestId("label"));
    pointer("pointerup", view.getByTestId("label"));
    expect(row.hasAttribute("data-pressed")).toBe(true);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(row.hasAttribute("data-pressed")).toBe(false);
  });

  it("lets go when another recognizer takes the touch", async () => {
    const view = touch(<Row pan />);
    const row = sized(view.getByTestId("row"));
    const label = view.getByTestId("label");
    pointer("pointerdown", label, 10, 10);
    expect(row.hasAttribute("data-pressed")).toBe(true);
    pointer("pointermove", label, 40, 11);
    await act(async () => {
      await Promise.resolve();
    });
    expect(row.hasAttribute("data-pressed")).toBe(false);
    pointer("pointerup", label, 40, 11);
  });

  it("lets go when the finger slides off", () => {
    const view = touch(<Row />);
    const row = view.getByTestId("row");
    const label = view.getByTestId("label");
    pointer("pointerdown", label, 0, 0);
    expect(row.hasAttribute("data-pressed")).toBe(true);
    pointer("pointermove", label, 0, 60);
    expect(row.hasAttribute("data-pressed")).toBe(false);
    pointer("pointerup", label, 0, 60);
  });

  it("leaves a press on a nested pressable to that one", () => {
    const view = touch(
      <Row>
        <Inner />
      </Row>,
    );
    pointer("pointerdown", view.getByTestId("inner"));
    expect(view.getByTestId("inner").hasAttribute("data-pressed")).toBe(true);
    expect(view.getByTestId("row").hasAttribute("data-pressed")).toBe(false);
    pointer("pointerup", view.getByTestId("inner"));
  });

  it("ignores a mouse", () => {
    const view = touch(<Row />);
    pointer("pointerdown", view.getByTestId("label"), 10, 10, "mouse");
    expect(view.getByTestId("row").hasAttribute("data-pressed")).toBe(false);
  });

  it("grows a ripple on Android and fades it on release", () => {
    vi.useFakeTimers();
    const view = touch(<Row />, "android");
    const row = sized(view.getByTestId("row"));
    pointer("pointerdown", view.getByTestId("label"), 70, 16);
    const ripple = row.querySelector("[data-slot=press-ripple]");
    expect(ripple).not.toBeNull();
    const wave = ripple!.querySelector<HTMLElement>("[data-slot=press-ripple-wave]")!;
    expect(wave.style.width).toBe("148px");
    expect(wave.style.left).toBe("-4px");
    expect(wave.style.top).toBe("-58px");
    pointer("pointerup", view.getByTestId("label"), 70, 16);
    expect(ripple!.hasAttribute("data-leaving")).toBe(true);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(row.querySelector("[data-slot=press-ripple]")).toBeNull();
  });

  it("draws no ripple on iOS", () => {
    const view = touch(<Row />, "ios");
    pointer("pointerdown", view.getByTestId("label"));
    expect(view.getByTestId("row").querySelector("[data-slot=press-ripple]")).toBeNull();
    pointer("pointerup", view.getByTestId("label"));
  });

  it("keeps the pressed look while held, past another recognizer taking the touch", async () => {
    const view = touch(<Row pan />);
    const row = sized(view.getByTestId("row"));
    const label = view.getByTestId("label");
    pointer("pointerdown", label, 10, 10);
    pointer("pointermove", label, 40, 11);
    const release = holdPressed(label);
    await act(async () => {
      await Promise.resolve();
    });
    expect(row.hasAttribute("data-pressed")).toBe(true);
    pointer("pointerup", label, 40, 11);
    expect(row.hasAttribute("data-pressed")).toBe(true);
    release();
    expect(row.hasAttribute("data-pressed")).toBe(false);
  });
});
