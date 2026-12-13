import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as ui from "../index";
import { FormFactorProvider } from "./FormFactor";
import { useTouchPlatform } from "./touch_platform";

function Platform() {
  return <span data-testid="platform">{useTouchPlatform() ?? "none"}</span>;
}

afterEach(() => {
  cleanup();
  delete window.__mistyPlatform;
  delete document.documentElement.dataset.platform;
  delete document.documentElement.dataset.formFactor;
});

describe("FormFactorProvider platform", () => {
  it("marks the root with the platform Misty's phone shell reports", () => {
    window.__mistyPlatform = "android";
    const view = render(
      <FormFactorProvider value="touch">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBe("android");
    expect(document.documentElement.dataset.formFactor).toBe("touch");
    expect(screen.getByTestId("platform").textContent).toBe("android");
    view.unmount();
    expect(document.documentElement.dataset.platform).toBeUndefined();
  });

  it("takes the platform it is given over the one the shell reports", () => {
    window.__mistyPlatform = "android";
    render(
      <FormFactorProvider value="touch" platform="ios">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBe("ios");
    expect(screen.getByTestId("platform").textContent).toBe("ios");
  });

  it("reads the platform from the browser without a shell", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Linux; Android 17; Pixel 10) AppleWebKit/537.36 Chrome/150.0 Mobile Safari/537.36",
    );
    render(
      <FormFactorProvider value="touch">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBe("android");
  });

  it("calls an iPhone's browser iOS", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    );
    render(
      <FormFactorProvider value="touch">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBe("ios");
  });

  it("has no platform on a computer", () => {
    window.__mistyPlatform = "ios";
    render(
      <FormFactorProvider value="desktop" platform="ios">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBeUndefined();
    expect(screen.getByTestId("platform").textContent).toBe("none");
  });

  it("marks only what it wraps in a local preview, leaving the root alone", () => {
    const view = render(
      <FormFactorProvider value="touch" platform="android" scope="local">
        <Platform />
      </FormFactorProvider>,
    );
    expect(document.documentElement.dataset.platform).toBeUndefined();
    const wrapper = view.container.querySelector("[data-form-factor]");
    expect(wrapper?.getAttribute("data-platform")).toBe("android");
    expect(screen.getByTestId("platform").textContent).toBe("android");
  });

  it("keeps the platform hook out of the public exports", () => {
    expect("useTouchPlatform" in ui).toBe(false);
    expect("detectTouchPlatform" in ui).toBe(false);
    expect("TouchPlatformContext" in ui).toBe(false);
  });
});
