import { describe, expect, it } from "vitest";
import { highlightCode, type CodeLanguage, type CodeTokenKind } from "./highlightCode";

const kinds = (code: string, language: CodeLanguage) =>
  highlightCode(code, language)
    .filter((token) => token.text.trim())
    .map((token) => [token.kind, token.text] as [CodeTokenKind, string]);

describe("highlightCode", () => {
  it("gives back exactly the code it was handed", () => {
    const samples: [string, CodeLanguage][] = [
      ['import { Button } from "@misty-ui/desktop";\nconst x = <Button size="md" />; // note', "tsx"],
      [".row { --gap: 4px; color: #fff; width: calc(100% - 2rem); }", "css"],
      ["npm run dev --watch # start\necho 'hi' | grep h", "bash"],
      ['{ "a": [1, -2.5e3, true, null], "b": "c" }', "json"],
      ["~~ ☃ €", "ts"],
    ];
    for (const [code, language] of samples)
      expect(highlightCode(code, language).map((token) => token.text).join("")).toBe(code);
  });

  it("reads script keywords, strings, types, tags, numbers and comments", () => {
    const tokens = kinds('const total: Total = `${a}` + "b" + 42; // sum\n/* block */ <Card></Card> <div />', "ts");
    expect(tokens).toEqual(
      expect.arrayContaining([
        ["keyword", "const"],
        ["property", "total"],
        ["type", "Total"],
        ["string", "`${a}`"],
        ["string", '"b"'],
        ["number", "42"],
        ["comment", "// sum"],
        ["comment", "/* block */"],
        ["tag", "<Card"],
        ["tag", "<div"],
      ]),
    );
  });

  it("marks a name before a call as a function and before = as a property", () => {
    const tokens = kinds("render(view); <Button size=\"md\" />", "tsx");
    expect(tokens).toContainEqual(["function", "render"]);
    expect(tokens).toContainEqual(["plain", "view"]);
    expect(tokens).toContainEqual(["property", "size"]);
  });

  it("reads CSS at-rules, properties, numbers, colors and functions", () => {
    const tokens = kinds('@media (min-width: 40rem) { .a { --tone: #a0b; margin: 12px; background: url("x.png"); } }', "css");
    expect(tokens).toEqual(
      expect.arrayContaining([
        ["keyword", "@media"],
        ["property", "min-width"],
        ["number", "40rem"],
        ["property", "--tone"],
        ["number", "#a0b"],
        ["number", "12px"],
        ["function", "url"],
        ["string", '"x.png"'],
      ]),
    );
  });

  it("reads shell commands, flags, strings and comments", () => {
    const tokens = kinds('git commit -m "msg" --amend 2 && ./run.sh # done', "bash");
    expect(tokens).toEqual(
      expect.arrayContaining([
        ["keyword", "git"],
        ["plain", "commit"],
        ["property", "-m"],
        ["string", '"msg"'],
        ["property", "--amend"],
        ["number", "2"],
        ["punctuation", "&&"],
        ["comment", "# done"],
      ]),
    );
  });

  it("tells JSON keys from string values", () => {
    const tokens = kinds('{"name": "misty", "n": 3, "ok": false}', "json");
    expect(tokens).toEqual(
      expect.arrayContaining([
        ["property", '"name"'],
        ["string", '"misty"'],
        ["number", "3"],
        ["keyword", "false"],
      ]),
    );
  });

  it("keeps runs of whitespace together as one plain token", () => {
    const tokens = highlightCode("a    b", "json");
    expect(tokens.map((token) => token.text)).toEqual(["a", "    ", "b"]);
  });
});
