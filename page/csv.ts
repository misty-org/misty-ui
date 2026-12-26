// A CSV file as a table on a page.
import type { JSONContent } from "@tiptap/core";
import { parseCsv } from "../canvas/database/csv";

const MOST_ROWS = 500;
const MOST_COLUMNS = 26;

export function csvToRows(text: string): JSONContent[] {
  const lines = parseCsv(text).slice(0, MOST_ROWS);
  const width = Math.min(MOST_COLUMNS, Math.max(0, ...lines.map((line) => line.length)));
  if (!width) return [];
  const content = lines.map((line, index) => ({
    type: "tableRow",
    content: Array.from({ length: width }, (_, at) => ({
      type: index ? "tableCell" : "tableHeader",
      content: [
        {
          type: "paragraph",
          ...(line[at] ? { content: [{ type: "text", text: line[at] }] } : {}),
        },
      ],
    })),
  }));
  return [{ type: "row", content: [{ type: "table", content }] }];
}
