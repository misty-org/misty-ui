// @vitest-environment node
// It reads the source files from disk, which only Node gives.
import { readdirSync,readFileSync,statSync } from "node:fs";
import { join,relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe,expect,it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

const layout =
  /^(?:width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset|inset-inline|inset-block|margin(?:-\w+)?|padding(?:-\w+)?|grid-template-rows|grid-template-columns|flex-basis|all)$/;

const frozen = [
  "desktop/src/layout/FramedPage.tsx: width",
  "desktop/src/patterns/MediaPlayerCard.tsx: grid-template-rows",
  "desktop/src/patterns/MediaPlayerCard.tsx: height",
  "desktop/src/patterns/MediaPlayerCard.tsx: margin",
  "desktop/src/patterns/MediaPlayerCard.tsx: width",
  "desktop/src/patterns/pointerReorder.css: height",
  "desktop/src/patterns/pointerReorder.css: left",
  "desktop/src/patterns/pointerReorder.css: top",
  "desktop/src/patterns/pointerReorder.css: width",
  "desktop/styles/animations.css: left",
  "desktop/styles/components.css: height",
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
    for (const path of [...files(join(root, "desktop/src")), ...files(join(root, "desktop/styles"))]) {
      for (const property of animated(path, readFileSync(path, "utf8"))) {
        if (layout.test(property)) breaks.add(`${relative(root, path)}: ${property}`);
      }
    }
    const fresh = [...breaks].filter((entry) => !frozen.includes(entry)).sort();
    const paid = frozen.filter((entry) => !breaks.has(entry)).sort();
    expect({ fresh, paid }).toEqual({ fresh: [], paid: [] });
  });
});
