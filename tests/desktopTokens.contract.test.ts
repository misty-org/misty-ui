// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("../desktop/styles/desktop.css", import.meta.url), "utf8");
const desktop = source.split('[data-form-factor="desktop"] {')[1].split("}")[0];
const touch = source.split('[data-form-factor="touch"]:not(:root) {')[1].split("}")[0];
const base = readFileSync(new URL("../desktop/styles/theme.css", import.meta.url), "utf8");

function value(css: string, name: string) {
  const match = new RegExp("--" + name + ":\\s*([\\d.]+)rem;").exec(css);
  expect(match, name + " should scale with the reader's root size").not.toBeNull();
  return Number(match![1]) * 16;
}

describe("desktop density", () => {
  it("draws every desktop glyph smaller than the frame it sits in", () => {
    const step = value(desktop, "spacing");
    expect(step).toBeCloseTo(4.4);
    expect(value(desktop, "ui-control-radius")).toBe(6);
    expect(value(desktop, "ui-control-inset")).toBe(6);
    expect(value(desktop, "ui-control-glyph")).toBe(18);
    expect(value(desktop, "ui-icon")).toBe(16);
    expect(desktop).toContain("--ui-icon-compact: var(--ui-icon);");
    expect(value(desktop, "ui-icon-detail")).toBe(14);
    expect(desktop).toContain("--ui-icon-leading: var(--ui-icon);");
    for (const role of ["icon-inset", "bar-inset"])
      expect(desktop).toContain(`--ui-${role}: var(--ui-control-inset);`);
    expect(desktop).toContain("--ui-control-size: calc(var(--ui-control-glyph) + 2 * var(--ui-control-inset))");
    for (const role of ["menu", "nav"])
      expect(desktop).toContain(`--ui-${role}-height: var(--ui-control-size);`);
    expect(desktop).toContain("--ui-header: var(--ui-bar-height);");
    expect(touch).toContain("--ui-header: calc(var(--spacing) * 12);");
    expect(desktop).not.toMatch(/\b(font-size|zoom|transform):/);
  });

  it("gives every tag one height, and a heading its controls' height", () => {
    expect(value(desktop, "ui-tag-size")).toBe(20);
    expect(desktop).toContain("--ui-heading-height: var(--ui-control-size);");
    for (const file of ["display/Badge", "display/CountMark", "display/Kbd", "display/StateMark"])
      expect(readFileSync(new URL(`../desktop/src/${file}.tsx`, import.meta.url), "utf8")).toContain("(--ui-tag-size)");
    for (const file of ["layout/SectionHeading", "navigation/NavRow"])
      expect(readFileSync(new URL(`../desktop/src/${file}.tsx`, import.meta.url), "utf8")).toContain("h-(--ui-heading-height)");
  });

  it("keeps all surface corners on the shared radius scale", () => {
    for (const [name, pixels] of Object.entries({ xs: 3, sm: 5, md: 9, lg: 11, xl: 15, "2xl": 17 }))
      expect(value(base, "radius-" + name)).toBe(pixels);
  });

  it("derives nested actions from the same frame glyph with half the regular inset", () => {
    const controls = readFileSync(new URL("../desktop/styles/primitives.css", import.meta.url), "utf8");
    expect(controls).not.toContain("--ui-icon: var(--ui-icon-compact)");
    expect(desktop).toContain("--ui-control-inset-small: calc(var(--ui-control-inset) / 2)");
    expect(desktop).toContain("--ui-control-size-small: calc(var(--ui-control-glyph) + 2 * var(--ui-control-inset-small))");
    expect(desktop).toContain("--ui-tab-close-size: var(--ui-control-size-small)");
  });

  it.each([
    ["micro", 11, 14],
    ["caption", 13, 18],
    ["meta", 13, 18],
    ["control", 14, 20],
    ["body", 15, 23],
    ["page", 16, 24],
    ["title", 18, 24],
    ["display", 24, 30],
  ] as const)("scales the %s role and line box together", (role, size, line) => {
    expect(value(desktop, "text-" + role)).toBeCloseTo(size);
    expect(value(desktop, "text-" + role + "--line-height")).toBeCloseTo(line);
    expect(value(touch, "text-" + role)).toEqual(value(base, "text-" + role));
  });

  it("keeps touch previews on the standalone host grid", () => {
    for (const role of ["spacing", "ui-icon", "ui-icon-compact", "ui-icon-detail", "ui-icon-leading"])
      expect(value(touch, role)).toEqual(value(base, role));
  });
});
