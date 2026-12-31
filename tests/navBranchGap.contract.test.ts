import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const navRow = readFileSync(join(root, "desktop/src/navigation/NavRow.tsx"), "utf8");
const branchCss = readFileSync(join(root, "desktop/styles/primitives.css"), "utf8");

const step = (value: string) => Number(value);

describe("nav branch spacing", () => {
  it("keeps a branch as far from its parent row as rows are from each other, wherever it sits", () => {
    const listGap = /data-slot="nav-list"[^>]*className=\{cn\("grid [^"]*\bgap-([\d.]+)"/.exec(navRow);
    expect(listGap, "NavList's row gap").not.toBeNull();
    const rowsInBranch = /\[data-slot="nav-branch"\]\s*\{[^}]*gap:\s*calc\(var\(--spacing\)\s*\*\s*([\d.]+)\)/.exec(branchCss);
    expect(rowsInBranch, "the gap between a branch's rows").not.toBeNull();
    const outside =
      /:not\(\[data-slot="nav-list"\]\)\s*>\s*\[data-slot="nav-branch"\]\s*\{[^}]*margin-top:\s*calc\(var\(--spacing\)\s*\*\s*([\d.]+)\)/.exec(
        branchCss,
      );
    expect(outside, "a branch wrapped with its parent row keeps the list's gap above it").not.toBeNull();
    expect(step(rowsInBranch![1])).toBe(step(listGap![1]));
    expect(step(outside![1])).toBe(step(listGap![1]));
  });
});
