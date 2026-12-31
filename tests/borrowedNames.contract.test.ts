// @vitest-environment node
// It reads the repo's files from disk, which only Node gives.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

const borrowed =
  /t3 ?code|herdr|\borca\b|casual ?office|\bcasual[-_](?:doc|calc|slide)|opencalc|opencanvas|openslide|openpresent|\bopendoc\b|skydive|heyclicky/i;

// The copyright lines the original authors wrote stay, documents saved by earlier versions carry
// two old format names, and a workspace may be named after the whale.
const allowed =
  /^\W*Copyright 2026 .*CasualOffice\W*$|org\.casualoffice\.normalized-json|vnd\.casualoffice\.document\+json|^\s*"Orca",$/gm;

// NOTICE names the projects by law, and the spelling lists hold ordinary words.
const skipped = /(^|\/)NOTICE$|lock\.json$|^desktop\/docs\/dict\/|borrowed_names\.contract\.test\.ts$/;
const media = /\.(?:ttf|woff2|png|jpg|ico)$/;

function trackedFiles(): string[] {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 })
    .split("\0")
    .filter((file) => file && !skipped.test(file) && existsSync(root + file));
}

/** A file's lines; of a built engine, the readable strings inside it. */
function linesOf(file: string): string[] {
  if (media.test(file)) return [];
  if (!file.endsWith(".wasm")) return readFileSync(root + file, "utf8").split("\n");
  return readFileSync(root + file, "latin1").match(/[\x20-\x7e]{8,}/g) ?? [];
}

describe("borrowed names contract", () => {
  it("keeps other projects' names out of the library's files, except in NOTICE", () => {
    const failures = trackedFiles().flatMap((file) => [
      ...(borrowed.test(file) ? [file] : []),
      ...linesOf(file).flatMap((line, index) =>
        borrowed.test(line.replace(allowed, ""))
          ? [`${file}:${index + 1}: ${line.trim().slice(0, 120)}`]
          : [],
      ),
    ]);
    expect(failures, failures.join("\n")).toEqual([]);
  }, 30_000);
});
