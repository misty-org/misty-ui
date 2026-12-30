// @vitest-environment node
// Reads source and stylesheet files from disk, which only Node provides.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const scanDirs = [
  "src",
  "styles",
  "canvas",
  "page",
  "docs",
  "slides",
  "sheets",
  "native",
  "site",
  "scripts",
];
const extensions = new Set([".css", ".ts", ".tsx", ".js", ".mjs"]);

// Matches decimal pixel literals such as `0.5px`, `.5px`, `-1.5px`, `border-[0.5px]`,
// and underscore-separated Tailwind arbitrary values like `shadow-[inset_0_0_0_1.5px_...]`.
const decimalPxPattern = /(?<![A-Za-z0-9.])(?:\d+\.\d+|\.\d+)px(?![A-Za-z0-9])/gi;

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (extensions.has(extname(name)) && !/\.test\.[cm]?[jt]sx?$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

/** Strips comments while preserving line breaks so reported line numbers match the source file. */
function stripComments(source: string, extension: string): string {
  if (extension === ".css") {
    return source.replace(/\/\*[\s\S]*?\*\//g, (block) => "\n".repeat(block.split("\n").length - 1));
  }
  let out = "";
  let inString: string | null = null;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]!;
    if (inString) {
      out += char;
      if (char === "\\" && i + 1 < source.length) {
        out += source[i + 1]!;
        i += 1;
        continue;
      }
      if (char === inString) inString = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      inString = char;
      out += char;
      continue;
    }
    if (char === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += "\n".repeat(source.slice(i, stop).split("\n").length - 1);
      i = stop - 1;
      continue;
    }
    if (char === "/" && source[i + 1] === "/") {
      const end = source.indexOf("\n", i + 2);
      if (end === -1) break;
      out += "\n";
      i = end;
      continue;
    }
    out += char;
  }
  return out;
}

describe("no decimal px values", () => {
  it("uses only whole-integer px values across misty-ui styles and components", () => {
    const violations: string[] = [];
    for (const dir of scanDirs) {
      for (const file of walk(join(root, dir))) {
        const cleaned = stripComments(readFileSync(file, "utf8"), extname(file));
        const lines = cleaned.split("\n");
        for (let index = 0; index < lines.length; index += 1) {
          const line = lines[index]!;
          for (const match of line.matchAll(decimalPxPattern)) {
            violations.push(`${relative(root, file)}:${index + 1}: ${match[0]}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
