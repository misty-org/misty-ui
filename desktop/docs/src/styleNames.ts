// SPDX-License-Identifier: Apache-2.0

const UI_NAMES = new Map<string, string>([
  ["normal", "Normal"],
  ["title", "Title"],
  ["subtitle", "Subtitle"],
  ["header", "Header"],
  ["footer", "Footer"],
  ["caption", "Caption"],
  ["quote", "Quote"],
  ["intense quote", "Intense Quote"],
  ["no spacing", "No Spacing"],
  ["body text", "Body Text"],
  ["list paragraph", "List Paragraph"],
  ["normal indent", "Normal Indent"],
  ["footnote text", "Footnote Text"],
  ["endnote text", "Endnote Text"],
  ["annotation text", "Comment Text"],
  ["annotation subject", "Comment Subject"],
  ["index heading", "Index Heading"],
  ["table of figures", "Table of Figures"],
  ["table of authorities", "Table of Authorities"],
  ["toa heading", "TOA Heading"],
  ["toc heading", "TOC Heading"],
  ["envelope address", "Envelope Address"],
  ["envelope return", "Envelope Return"],
  ["macro", "Macro Text"],
  ["balloon text", "Balloon Text"],
  ["plain text", "Plain Text"],
]);

const NUMBERED: [RegExp, string][] = [
  [/^heading ([1-9])$/i, "Heading"],
  [/^toc ([1-9])$/i, "TOC"],
  [/^index ([1-9])$/i, "Index"],
];

export function styleDisplayName<T>(name: T): T | string {
  if (typeof name !== "string" || !name) return name;
  const fixed = UI_NAMES.get(name.toLowerCase());
  if (fixed) return fixed;
  for (const [pattern, family] of NUMBERED) {
    const match = pattern.exec(name);
    if (match) return `${family} ${match[1]}`;
  }
  return name;
}
