// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Mark } from "../desktop/src/icons/Mark";

const icons = new URL("../desktop/src/icons/", import.meta.url);
const marks = JSON.parse(readFileSync(new URL("marks.json", icons), "utf8")) as Record<
  string,
  { name: string; kinds: string[]; render: string; aliases?: string[]; source: string }
>;
const artwork = readdirSync(new URL("marks/", icons))
  .filter((name) => name.endsWith(".svg"))
  .map((name) => name.slice(0, -4))
  .sort();

const DARK = "#131313";
const LIGHT = "#ffffff";
const MIN_CONTRAST = 1.6;

const named: Record<string, string | null> = {
  black: "#000000",
  white: "#ffffff",
  none: null,
  transparent: null,
};

function paint(value: string): string | null {
  const color = value.trim().toLowerCase();
  if (color in named) return named[color];
  if (color === "currentcolor" || color === "inherit") return "theme";
  if (color.startsWith("url(")) return null;
  const short = /^#([0-9a-f]{3})$/.exec(color);
  if (short) return `#${[...short[1]].map((digit) => digit + digit).join("")}`;
  const long = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(color);
  if (long) return `#${long[1]}`;
  const rgb = /^rgba?\(([^)]*)\)$/.exec(color);
  if (rgb) {
    const [r, g, b] = rgb[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    return `#${[r, g, b].map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
  }
  return null;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function svgPaints(text: string): (string | null)[] {
  const paints = [...text.matchAll(/(?:fill|stroke|stop-color)\s*[=:]\s*"?([^";>]+)"?/g)].map(
    (match) => paint(match[1]),
  );
  return /fill\s*[=:]/.test(text) ? paints : [...paints, "#000000"];
}

const markSvgs = Object.entries(marks).map(([id, entry]) => ({
  id,
  render: entry.render,
  text: readFileSync(new URL(`marks/${id}.svg`, icons), "utf8"),
}));

function themeFit(paints: (string | null)[], background: string): "fine" | "partly" | "gone" {
  if (paints.includes("theme")) return "fine";
  const colors = paints.filter((color): color is string => Boolean(color));
  if (!colors.length) return "fine";
  const contrasts = colors.map((color) => contrast(color, background));
  if (Math.max(...contrasts) < MIN_CONTRAST) return "gone";
  return Math.min(...contrasts) < MIN_CONTRAST ? "partly" : "fine";
}

describe("marks registry", () => {
  it("has one artwork file for every entry and an entry for every file", () => {
    expect(artwork).toEqual(Object.keys(marks).sort());
  });

  it("keeps mark_assets.ts in step with marks.json", () => {
    const assets = readFileSync(new URL("mark_assets.ts", icons), "utf8");
    for (const id of Object.keys(marks)) expect(assets).toContain(`"./marks/${id}.svg?no-inline"`);
  });

  it("gives every entry a name, a kind, a known render and a source", () => {
    for (const [id, entry] of Object.entries(marks)) {
      expect(entry.name, id).toBeTruthy();
      expect(entry.kinds.length, id).toBeGreaterThan(0);
      for (const kind of entry.kinds) expect(["brand", "engine", "provider"], id).toContain(kind);
      expect(["theme", "color", "plate-dark", "plate-light"], id).toContain(entry.render);
      expect(entry.source, id).toBeTruthy();
    }
  });

  it("never gives two marks the same alias or an alias that is another mark's id", () => {
    const seen = new Map<string, string>();
    for (const [id, entry] of Object.entries(marks)) {
      for (const alias of entry.aliases ?? []) {
        expect(marks[alias], `${alias} on ${id} is also a mark`).toBeUndefined();
        expect(seen.get(alias), `${alias} on ${id}`).toBeUndefined();
        seen.set(alias, id);
      }
    }
  });

  it("reads on both themes as its render says, on a plate only where it would disappear", () => {
    const problems: string[] = [];
    for (const { id, render, text } of markSvgs) {
      if (render === "theme") continue;
      const paints = svgPaints(text);
      const fit = { dark: themeFit(paints, DARK), light: themeFit(paints, LIGHT) };
      if (render === "color") {
        for (const theme of ["dark", "light"] as const)
          if (fit[theme] === "gone")
            problems.push(`${id}: disappears on the ${theme} theme; use the brand's variant`);
        continue;
      }
      const plate = render === "plate-dark" ? "dark" : "light";
      const bare = plate === "dark" ? "light" : "dark";
      if (fit[bare] === "gone")
        problems.push(`${id}: disappears on the ${bare} theme, where it has no plate`);
      if (fit[plate] === "fine")
        problems.push(`${id}: on a ${plate} plate it doesn't need; render it as color`);
    }
    expect(problems).toEqual([]);
  });

  it("never follows the system's theme in place of the app's", () => {
    const following = markSvgs
      .filter(({ render, text }) => render !== "theme" && /@media/.test(text))
      .map(({ id }) => id);
    expect(following).toEqual([]);
  });

  it("never renders a blank logo", () => {
    for (const subject of ["no-such-brand", "engine:no-such-engine", "misty", "engine:misty", null])
      expect(renderToStaticMarkup(createElement(Mark, { of: subject })), String(subject)).toMatch(/^<\w/);
  });
});
