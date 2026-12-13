import { afterEach, describe, expect, it, vi } from "vitest";
import { installRevealFocused, revealField } from "./reveal_focused";
import type { DeviceFrame } from "./device_frame";

function page(fieldBottom: number) {
  const scroller = document.createElement("div");
  scroller.dataset.slot = "stack-page";
  const field = document.createElement("input");
  scroller.append(field);
  document.body.append(scroller);
  field.getBoundingClientRect = () =>
    ({
      top: fieldBottom - 36,
      bottom: fieldBottom,
      left: 0,
      right: 100,
      width: 100,
      height: 36,
    }) as DOMRect;
  const scrollBy = vi.fn();
  scroller.scrollBy = scrollBy as unknown as typeof scroller.scrollBy;
  return { scroller, field, scrollBy };
}

function setKeyboard(keyboard: number) {
  window.__mistyFrame = { seq: keyboard, keyboard } as DeviceFrame;
  window.dispatchEvent(new CustomEvent("misty:frame"));
}

afterEach(() => {
  document.body.innerHTML = "";
  delete window.__mistyFrame;
  vi.useRealTimers();
});

describe("revealField", () => {
  it("scrolls by the keyboard's overlap plus one step", () => {
    const { field, scrollBy } = page(window.innerHeight - 100);
    expect(revealField(field, 300)).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: 200 + 4.5 }));
  });

  it("leaves a field the keyboard doesn't cover", () => {
    const { field, scrollBy } = page(100);
    expect(revealField(field, 300)).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("leaves a field outside a stack page or sheet", () => {
    const field = document.createElement("input");
    document.body.append(field);
    field.getBoundingClientRect = () => ({ bottom: window.innerHeight }) as DOMRect;
    expect(revealField(field, 300)).toBe(false);
  });
});

describe("installRevealFocused", () => {
  it("waits for the keyboard's frame, then reveals the focused field", () => {
    const stop = installRevealFocused();
    const { field, scrollBy } = page(window.innerHeight - 50);
    field.focus();
    expect(scrollBy).not.toHaveBeenCalled();
    setKeyboard(320);
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: 270 + 4.5 }));
    stop();
  });

  it("stops waiting after a second", () => {
    vi.useFakeTimers();
    const stop = installRevealFocused();
    const { field, scrollBy } = page(window.innerHeight - 50);
    field.focus();
    vi.advanceTimersByTime(1100);
    setKeyboard(320);
    expect(scrollBy).not.toHaveBeenCalled();
    stop();
  });

  it("ignores a field that lost focus before the keyboard came", () => {
    const stop = installRevealFocused();
    const { field, scrollBy } = page(window.innerHeight - 50);
    field.focus();
    field.blur();
    setKeyboard(320);
    expect(scrollBy).not.toHaveBeenCalled();
    stop();
  });
});
