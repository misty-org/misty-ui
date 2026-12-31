import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { popupSurfaceClass } from "./popupStyles";

const root = resolve(process.cwd(), "desktop");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

const shadowOrRing = /(?<![\w:-])(?:shadow-(?!none\b)[\w[]|ring-(?:1|2|\[)|ring-cream)/;

describe("popup edges", () => {
  it("the popup surface draws its edge with popup-edge and casts no shadow", () => {
    expect(popupSurfaceClass.split(/\s+/)).toContain("popup-edge");
    expect(popupSurfaceClass).not.toMatch(shadowOrRing);
    expect(popupSurfaceClass).not.toMatch(/(?<![\w-])border(?:-|\b)/);
  });

  it("the global popup rule and popup-edge draw flat sheets with an ultra-faint edge and no shadow", () => {
    const flat = ["border: 1px solid var(--color-edge-faint);", "outline: none !important;"];
    const overlays = read("styles/primitives.css");
    const utility = overlays.match(/@utility popup-edge \{[\s\S]*?\n\}/)?.[0];
    expect(utility).toBeTruthy();
    for (const line of flat) {
      expect(overlays).toContain(line);
      expect(utility).toContain(line);
    }
    const chrome = overlays.match(/\[data-popup-surface\]\s*\):not\([^{]+\{([^}]*)\}/)?.[1] ?? "";
    expect(chrome).not.toMatch(/outline:\s*1px/);
    expect(chrome).toContain("box-shadow: none;");
    expect(chrome).toContain("outline: none !important;");
  });

  it("every Radix popup that sets an inline outline is covered by the edge rule", () => {
    const overlays = read("styles/primitives.css");
    for (const slot of [
      "dropdown-menu-content",
      "dropdown-menu-sub-content",
      "context-menu-content",
      "context-menu-sub-content",
      "select-content",
    ])
      expect(overlays).toContain(`[data-slot="${slot}"]`);
  });

  it("no shared popup or dialog surface adds a shadow or a ring edge of its own", () => {
    const dir = resolve(root, "src/overlays");
    const skip = new Set(["FloatingPip.tsx"]);
    const offenders = readdirSync(dir)
      .filter((name) => name.endsWith(".tsx") && !name.includes(".test.") && !skip.has(name))
      .filter((name) => shadowOrRing.test(read(`src/overlays/${name}`)));
    expect(offenders).toEqual([]);
  });
});
