// @vitest-environment node
// It reads the theme from disk, which only Node gives.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { springEasing, springs, type SpringName } from "@misty-ui/shared/gestures/spring";

const theme = readFileSync(fileURLToPath(new URL("../desktop/styles/theme.css", import.meta.url)), "utf8");

function token(name: string, source = theme): string | undefined {
  return new RegExp(String.raw`--${name}:\s*([^;]+);`)
    .exec(source)?.[1]
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+/g, " ")
    .trim();
}

function block(selector: string): string {
  const start = theme.indexOf(`${selector} {`);
  expect(start, `${selector} in theme.css`).toBeGreaterThanOrEqual(0);
  return theme.slice(start, theme.indexOf("}", start));
}

function rem(value: string | undefined): number {
  const match = /^([\d.]+)rem$/.exec(value ?? "");
  expect(match, `${value} in rem`).not.toBeNull();
  return Number(match![1]) * 16;
}

const roles = ["micro", "caption", "meta", "control", "body", "page", "title", "display"];

describe("touch tokens", () => {
  it.each(Object.keys(springs) as SpringName[])(
    "keeps the %s spring's CSS easing in step with its physics",
    (name) => {
      const { easing, duration } = springEasing(springs[name]);
      expect(token(`ease-spring-${name}`)).toBe(easing);
      expect(token(`duration-spring-${name}`)).toBe(`${duration}ms`);
    },
  );

  it.each([
    ["touch-hit", 10, 11],
    ["touch-row", 11, 12],
    ["touch-bar", 11, 14],
    ["touch-header", 10, 13],
  ])("sizes --%s in whole spacing steps on iOS and on Android", (name, ios, android) => {
    expect(token(name)).toBe(`calc(var(--spacing) * ${ios})`);
    expect(token(name, block('[data-platform="android"]'))).toBe(
      `calc(var(--spacing) * ${android})`,
    );
  });

  it("changes only the touch sizes per platform, never the spacing step or the type roles", () => {
    const android = block('[data-platform="android"]');
    const names = [...android.matchAll(/(--[\w-]+):/g)].map((match) => match[1]).sort();
    expect(names).toEqual(["--touch-bar", "--touch-header", "--touch-hit", "--touch-row"]);
  });

  it.each(roles)(
    "lets the %s role's line follow its size on touch, at the role's own ratio",
    (role) => {
      const size = rem(token(`text-${role}`));
      const line = rem(token(`text-${role}--line-height`));
      const touch = token(`text-${role}--line-height`, block('[data-form-factor="touch"]'));
      const match = new RegExp(String.raw`^calc\(var\(--text-${role}\) \* (\d+) / (\d+)\)$`).exec(
        touch ?? "",
      );
      expect(match, touch).not.toBeNull();
      expect((size * Number(match![1])) / Number(match![2])).toBeCloseTo(line, 6);
    },
  );

  it("never scales the spacing step or the root's font size for text size", () => {
    expect(theme.match(/--spacing:/g)).toHaveLength(1);
    expect(theme).not.toMatch(/html\s*\{[^}]*font-size/);
  });

  it("steps every weight up a step for Bold Text", () => {
    const bold = block("[data-bold-text]");
    expect(token("font-weight-normal", bold)).toBe("500");
    expect(token("font-weight-medium", bold)).toBe("600");
    expect(token("font-weight-semibold", bold)).toBe("700");
  });

  it("draws stronger edges and muted text for more contrast, set by the shell or by the system", () => {
    const set = block(':root[data-form-factor="touch"][data-contrast="more"]');
    const media = theme.slice(theme.indexOf("@media (prefers-contrast: more)"));
    expect(media).toContain(':root[data-form-factor="touch"] {');
    for (const source of [set, media]) {
      expect(token("hairline", source)).toBe("1px");
      for (const name of [
        "misty-theme-border",
        "misty-theme-border-strong",
        "misty-theme-text-muted",
      ]) {
        expect(token(name, source)).toMatch(
          /^color-mix\(in srgb, var\(--misty-theme-text\) \d+%, var\(--misty-theme-bg\)\)$/,
        );
      }
    }
  });

  it("starts the safe area and the keyboard at the system's own values", () => {
    for (const side of ["top", "right", "bottom", "left"]) {
      expect(token(`inset-${side}`)).toBe(`env(safe-area-inset-${side}, 0px)`);
    }
    expect(token("keyboard-h")).toBe("0px");
  });
});
