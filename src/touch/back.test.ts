import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormFactorProvider } from "../lib/FormFactor";
import { resetBackRegistry, useBackHandler, type BackHandlers } from "./back";

function touchWrapper({ children }: { children: ReactNode }) {
  return createElement(FormFactorProvider, {
    value: "touch",
    platform: "android",
    children,
  });
}

function desktopWrapper({ children }: { children: ReactNode }) {
  return createElement(FormFactorProvider, { value: "desktop", children });
}

function handler(active: boolean, handlers: BackHandlers, wrapper = touchWrapper) {
  return renderHook(({ on, own }: { on: boolean; own: BackHandlers }) => useBackHandler(on, own), {
    initialProps: { on: active, own: handlers },
    wrapper,
  });
}

function back(phase: string, extra: Record<string, unknown> = {}) {
  act(() => {
    window.dispatchEvent(
      new CustomEvent("misty:back", {
        detail: { phase, progress: 0, edge: "left", x: 0, y: 0, ...extra },
      }),
    );
  });
}

function escape() {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
}

beforeEach(() => {
  resetBackRegistry();
});

afterEach(() => {
  cleanup();
  delete window.__mistySetBackEnabled;
});

describe("useBackHandler", () => {
  it("tells the shell whether any handler is active", () => {
    const enabled = vi.fn();
    window.__mistySetBackEnabled = enabled;
    const view = handler(false, { layer: "page", onBack: () => {} });
    expect(enabled).not.toHaveBeenCalled();
    view.rerender({ on: true, own: { layer: "page", onBack: () => {} } });
    expect(enabled).toHaveBeenLastCalledWith(true);
    view.rerender({ on: false, own: { layer: "page", onBack: () => {} } });
    expect(enabled).toHaveBeenLastCalledWith(false);
    expect(enabled).toHaveBeenCalledTimes(2);
  });

  it("turns the shell's back off when the last active handler unmounts", () => {
    const enabled = vi.fn();
    window.__mistySetBackEnabled = enabled;
    const view = handler(true, { layer: "sheet", onBack: () => {} });
    expect(enabled).toHaveBeenLastCalledWith(true);
    view.unmount();
    expect(enabled).toHaveBeenLastCalledWith(false);
  });

  it("gives a bare commit to the handler made active last on the same layer", () => {
    const first = vi.fn();
    const second = vi.fn();
    handler(true, { layer: "sheet", onBack: first });
    handler(true, { layer: "sheet", onBack: second });
    back("commit");
    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });

  it("lets a higher layer win over one made active later", () => {
    const sheet = vi.fn();
    const page = vi.fn();
    handler(true, { layer: "sheet", onBack: sheet });
    handler(true, { layer: "page", onBack: page });
    back("commit");
    expect(sheet).toHaveBeenCalledOnce();
    expect(page).not.toHaveBeenCalled();
  });

  it("goes back to the tab bar once the stack has nothing to pop", () => {
    const tab = vi.fn();
    const page = vi.fn();
    handler(true, { layer: "tab", onBack: tab });
    const stack = handler(true, { layer: "page", onBack: page });
    back("commit");
    expect(page).toHaveBeenCalledOnce();
    stack.rerender({ on: false, own: { layer: "page", onBack: page } });
    back("commit");
    expect(tab).toHaveBeenCalledOnce();
  });

  it("holds a gesture it started until the gesture ends", () => {
    const first = {
      layer: "page" as const,
      onStart: vi.fn(),
      onProgress: vi.fn(),
      onBack: vi.fn(),
    };
    const later = {
      layer: "page" as const,
      onStart: vi.fn(),
      onProgress: vi.fn(),
      onBack: vi.fn(),
    };
    handler(true, first);
    back("start", { edge: "right" });
    expect(first.onStart).toHaveBeenCalledWith("right");
    handler(true, later);
    back("progress", { progress: 0.4, edge: "right" });
    expect(first.onProgress).toHaveBeenCalledWith(0.4, "right");
    back("commit");
    expect(first.onBack).toHaveBeenCalledOnce();
    expect(later.onStart).not.toHaveBeenCalled();
    expect(later.onBack).not.toHaveBeenCalled();
  });

  it("cancels the held handler and keeps progress between 0 and 1", () => {
    const own = {
      layer: "sheet" as const,
      onProgress: vi.fn(),
      onCancel: vi.fn(),
      onBack: vi.fn(),
    };
    handler(true, own);
    back("start");
    back("progress", { progress: 3 });
    expect(own.onProgress).toHaveBeenCalledWith(1, "left");
    back("cancel");
    expect(own.onCancel).toHaveBeenCalledOnce();
    expect(own.onBack).not.toHaveBeenCalled();
    back("progress", { progress: 0.5 });
    expect(own.onProgress).toHaveBeenCalledTimes(1);
  });

  it("answers Escape on touch and marks it handled", () => {
    const onBack = vi.fn();
    handler(true, { layer: "dialog", onBack });
    const event = escape();
    expect(onBack).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves Escape alone when no handler is active", () => {
    const onBack = vi.fn();
    handler(false, { layer: "dialog", onBack });
    const event = escape();
    expect(onBack).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("answers VoiceOver's escape", () => {
    const onBack = vi.fn();
    handler(true, { layer: "search", onBack });
    act(() => {
      window.dispatchEvent(new CustomEvent("misty:escape"));
    });
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("does nothing on a computer", () => {
    const enabled = vi.fn();
    window.__mistySetBackEnabled = enabled;
    const onBack = vi.fn();
    handler(true, { layer: "sheet", onBack }, desktopWrapper);
    const event = escape();
    back("commit");
    expect(onBack).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    expect(enabled).not.toHaveBeenCalled();
  });

  it("calls the newest handler functions without registering again", () => {
    const first = vi.fn();
    const next = vi.fn();
    const view = handler(true, { layer: "page", onBack: first });
    view.rerender({ on: true, own: { layer: "page", onBack: next } });
    back("commit");
    expect(next).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });
});
