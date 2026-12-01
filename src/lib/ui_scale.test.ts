import { afterEach, describe, expect, it } from "vitest";
import { cssLengthPx, designPx, remCss, uiPx, uiScale } from "./ui_scale";

const root = document.documentElement;

afterEach(() => {
  root.style.removeProperty("--spacing");
  root.style.fontSize = "";
});

describe("ui_scale", () => {
  it("uses Tailwind's default step when no spacing is set", () => {
    root.style.fontSize = "16px";
    expect(remCss(16)).toBe("1rem");
    expect(uiScale()).toBe(1);
  });

  it("scales design pixels by Misty's 4.5px step", () => {
    root.style.fontSize = "16px";
    root.style.setProperty("--spacing", "0.28125rem");
    expect(uiScale()).toBeCloseTo(1.125);
    expect(uiPx(36)).toBeCloseTo(40.5);
    expect(designPx(40.5)).toBeCloseTo(36);
    expect(remCss(4)).toBe("0.28125rem");
  });

  it("reads a step given in pixels against the root size", () => {
    root.style.fontSize = "20px";
    root.style.setProperty("--spacing", "5px");
    expect(uiScale()).toBeCloseTo(1.25);
  });

  it("falls back to 16px and the default step for nonsense", () => {
    root.style.fontSize = "0px";
    root.style.setProperty("--spacing", "wide");
    expect(uiScale()).toBe(1);
  });

  it("reads a CSS length in pixels", () => {
    root.style.fontSize = "16px";
    expect(cssLengthPx("2rem")).toBe(32);
    expect(cssLengthPx("12px")).toBe(12);
    expect(cssLengthPx("auto")).toBe(0);
  });
});
