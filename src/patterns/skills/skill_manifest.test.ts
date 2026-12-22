import { describe, expect, it } from "vitest";
import { projectManifest } from "./skill_manifest";

const input = {
  name: "report",
  destination: "claude",
  description: 'Check: "versions" #1',
  instructions: "a\r\nb",
} as const;
describe("new project skills", () => {
  it("normalizes line endings and quotes descriptions without interpreting them", () => {
    const output = projectManifest(input);
    expect(output).toMatchObject({ ...input, instructions: "a\nb" });
    if (typeof output === "string") throw new Error(output);
    expect(output.preview).toContain(`description: ${JSON.stringify(input.description)}`);
  });
  it.each([
    ".hidden",
    "../escape",
    "a--b",
    "a-",
    "-a",
    "upperCase",
    "prn",
    "com0",
    "t".repeat(65),
  ])("rejects %s before preview", (name) => {
    expect(typeof projectManifest({ ...input, name })).toBe("string");
  });
  it("checks UTF-8 bytes of the complete preview and description", () => {
    expect(
      typeof projectManifest({ ...input, description: "é".repeat(513) }),
    ).toBe("string");
    expect(
      typeof projectManifest({
        ...input,
        instructions: "é".repeat(128 * 1024),
      }),
    ).toBe("string");
    expect(typeof projectManifest({ ...input, instructions: "a\0b" })).toBe(
      "string",
    );
  });
});
