import { describe, expect, it } from "vitest";
import { twemojiUrls } from "./twemoji_urls";

describe("twemojiUrls", () => {
  it("names every bundled drawing by its code points", () => {
    const names = Object.keys(twemojiUrls);
    expect(names.length).toBeGreaterThan(3000);
    expect(names).toContain("1f600");
    expect(twemojiUrls["1f600"]).toMatch(/1f600\.svg/);
    expect(names.every((name) => /^[0-9a-f-]+$/.test(name))).toBe(true);
  });
});
