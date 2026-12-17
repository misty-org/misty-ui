import { describe, expect, it } from "vitest";
import { manifestSummary, projectManifest } from "./skill_manifest";

describe("skill metadata", () => {
  it("reads Orca's folded and single-quoted fields and sequences without interpreting hooks", () => {
    const source = [
      "---",
      "description: >2-",
      "  Review a",
      "  workspace.",
      "model: 'user''s choice'",
      "allowed-tools:",
      "  - Read",
      "  - Write",
      "hooks:",
      "  key: ignored",
      "user-invocable: false # deliberate",
      "__proto__: object",
      "---",
      "agent: ignored",
    ].join("\r\n");
    expect(manifestSummary(source)).toEqual([
      { label: "Description", value: "Review a workspace." },
      { label: "Model", value: "user's choice" },
      { label: "Allowed tools", value: "Read, Write" },
      { label: "Hooks", value: "See source" },
      { label: "User invocable", value: "false" },
    ]);
  });
  it("never elevates body text or an unclosed header to a skill setting", () => {
    expect(manifestSummary("Details\n---\nmodel: x\n---")).toEqual([]);
    expect(manifestSummary("---\nmodel: x")).toEqual([]);
  });
});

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
    expect(manifestSummary(output.preview)).toEqual([
      { label: "Name", value: "report" },
      { label: "Description", value: input.description },
      { label: "Disable automatic invocation", value: "true" },
    ]);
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
