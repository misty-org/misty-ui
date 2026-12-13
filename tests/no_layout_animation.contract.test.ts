// @vitest-environment node
// It reads the source files from disk, which only Node gives.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

const layout =
  /^(?:width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset|inset-inline|inset-block|margin(?:-\w+)?|padding(?:-\w+)?|grid-template-rows|grid-template-columns|flex-basis|all)$/;

const frozen = [
  "src/display/RailTick.tsx: width",
  "src/layout/FramedPage.tsx: width",
  "src/navigation/SpaceRail.tsx: height",
  "src/navigation/SpaceRail.tsx: padding",
  "src/navigation/SpaceRail.tsx: width",
  "src/navigation/SpaceRail.tsx: grid-template-rows",
  "src/patterns/MediaPlayerCard.tsx: grid-template-rows",
  "src/patterns/MediaPlayerCard.tsx: height",
  "src/patterns/MediaPlayerCard.tsx: margin",
  "src/patterns/MediaPlayerCard.tsx: width",
  "src/patterns/pointer_reorder.css: height",
  "src/patterns/pointer_reorder.css: left",
  "src/patterns/pointer_reorder.css: top",
  "src/patterns/pointer_reorder.css: width",
  "styles/animations.css: left",
  "styles/components.css: height",
  "styles/components.css: max-width",
  "styles/components.css: min-width",
];

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

function properties(list: string): string[] {
  return list
    .split(",")
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);
}

function animated(path: string, source: string): string[] {
  const found: string[] = [];
  if (path.endsWith(".css")) {
    for (const [, block] of source.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
      for (const [, property] of block.matchAll(/([a-z-]+)\s*:/g)) found.push(property);
    }
    for (const [, value] of source.matchAll(/transition(?:-property)?\s*:\s*([^;]+);/g)) {
      found.push(...properties(value));
    }
  } else {
    for (const [, list] of source.matchAll(/transition-\[([^\]]+)\]/g)) found.push(...properties(list));
    for (const [, body] of source.matchAll(/\.animate\(\s*\[([\s\S]*?)\]\s*,/g)) {
      for (const [, property] of body.matchAll(/([A-Za-z]+)\s*:/g)) {
        found.push(property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`));
      }
    }
  }
  return found;
}

describe("no layout animation", () => {
  it("moves only transform, opacity and the like, never layout", () => {
    const breaks = new Set<string>();
    for (const path of [...files(join(root, "src")), ...files(join(root, "styles"))]) {
      for (const property of animated(path, readFileSync(path, "utf8"))) {
        if (layout.test(property)) breaks.add(`${relative(root, path)}: ${property}`);
      }
    }
    const fresh = [...breaks].filter((entry) => !frozen.includes(entry)).sort();
    const paid = frozen.filter((entry) => !breaks.has(entry)).sort();
    expect({ fresh, paid }).toEqual({ fresh: [], paid: [] });
  });
});
