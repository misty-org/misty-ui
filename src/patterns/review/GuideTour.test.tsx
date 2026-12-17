// T3 Code reviewGuideTour.test and pullRequestReviewGuideNormalize.test with
// the app's unified patch fixtures. No live checkout or provider calls.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useReviewTour } from "./GuideTour";
import { excerptRows, guideRows } from "./guide_excerpts";
import { parseGuide, stepTourPosition, type GuideFile } from "./review_guide";

const ref = { number: 6, headSha: "fa".repeat(20) };
const file: GuideFile = {
  path: "src/p.ts",
  added: 3,
  removed: 1,
  patch: [
    "diff --git a/src/p.ts b/src/p.ts",
    "--- a/src/p.ts",
    "+++ b/src/p.ts",
    "@@ -1,2 +1,3 @@",
    "-one",
    "+replacement",
    "+second",
    " unchanged",
    "@@ -9,0 +11 @@",
    "+isolated",
    "",
  ].join("\n"),
};
const other = { ...file, path: "image.png", patch: "Binary files differ" };
const excerpt = {
  path: file.path,
  side: "new" as const,
  start: 1,
  end: 1,
  caption: "Replacement",
};
const stop = { title: "Inspect the replacement", excerpts: [excerpt] };
const response = (value: unknown) => JSON.stringify({ ...ref, stops: [value] });
afterEach(cleanup);

it("keeps replacements together on both sides of a hunk and skips gaps", () => {
  const rows = guideRows(file);
  expect(excerptRows(rows, excerpt).map((r) => r.text.trim())).toEqual([
    "one",
    "replacement",
  ]);
  expect(
    excerptRows(rows, { side: "old", start: 1, end: 1 }).map((r) =>
      r.text.trim(),
    ),
  ).toEqual(["one", "replacement", "second"]);
  expect(excerptRows(rows, { side: "new", start: 4, end: 9 })).toEqual([]);
  const result = parseGuide(
    response({
      ...stop,
      excerpts: [{ ...excerpt, start: 11, end: 1 }],
      notes: [
        { path: file.path, line: 3, title: "Here" },
        { path: file.path, line: 8, title: "No code" },
      ],
    }),
    ref,
    [file, other],
  );
  expect(result[0]?.excerpts).toEqual([
    { ...excerpt, end: 3 },
    { ...excerpt, start: 11, end: 11, caption: "" },
  ]);
  expect(result[0]?.notes.map((n) => n.title)).toEqual(["Here"]);
  expect(result[1]?.files).toEqual([{ path: other.path }]);
});
it("merges adjacent excerpts, deduplicates files and never substitutes undeclared paths", () => {
  const guide = parseGuide(
    response({
      ...stop,
      files: [{ path: file.path }, { path: other.path }, { path: other.path }],
      excerpts: [excerpt, { ...excerpt, start: 2, end: 3 }],
    }),
    ref,
    [file, other],
  );
  expect(guide).toHaveLength(1);
  expect(guide[0]?.files).toHaveLength(1);
  expect(guide[0]?.excerpts).toEqual([{ ...excerpt, end: 3 }]);
  expect(guideRows({ ...file, path: "unknown.ts" })).toEqual([]);
  expect(guideRows({ ...file, patch: file.patch.repeat(2) })).toEqual([]);
  expect(guideRows(other)).toEqual([]);
});
it.each([
  response({ ...stop, title: " " }),
  response({ ...stop, excerpts: [{ ...excerpt, path: "../other.ts" }] }),
  response({ ...stop, excerpts: [{ ...excerpt, start: 5, end: 10 }] }),
  response({ ...stop, excerpts: [{ ...excerpt, start: -1 }] }),
  response({ ...stop, attention: { kind: "__proto__", note: "no" } }),
  response({ ...stop, questions: ["\u202ehidden"] }),
  response(stop).replace(ref.headSha, "a".repeat(40)),
  response(stop).replace('"number":6', '"number":7'),
  response({ ...stop, summary: "larger".repeat(12000) }).slice(0, 65536),
  "not a response",
])("rejects invalid or unrelated input %#", (raw) => {
  expect(() => parseGuide(raw, ref, [file])).toThrow();
});
it("clamps progress", () => {
  expect(stepTourPosition(0, -1, 2)).toBe(0);
  expect(stepTourPosition(1, 1, 2)).toBe(1);
});
function Tour({
  files,
  select,
}: {
  files: GuideFile[];
  select(path: string): void;
}) {
  const tour = useReviewTour(files, select, { reference: ref });
  return (
    <>
      <button onClick={tour.open}>Start</button>
      {tour.dialog}
    </>
  );
}
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
it("jumps to an exact displayed file, resumes, and resets on a changed patch", () => {
  const select = vi.fn();
  const page = render(<Tour files={[file, other]} select={select} />);
  click("Start");
  click("Next stop");
  const dialog = screen.getByRole("dialog");
  fireEvent.click(
    within(dialog).getByText("Open file diff   +3 −1", {
      normalizer: (value) => value,
    }),
  );
  expect(select).toHaveBeenCalledExactlyOnceWith(other.path);
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Start");
  expect(screen.getByText("Stop 2 of 2")).toBeTruthy();
  page.rerender(
    <Tour
      files={[{ ...file, patch: file.patch + "\n" }, other]}
      select={select}
    />,
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Start");
  expect(screen.getByText("Stop 1 of 2")).toBeTruthy();
});
it("keeps the reviewed input inert, requires confirmation and returns to file order", () => {
  const select = vi.fn();
  render(<Tour files={[file, other]} select={select} />);
  click("Start");
  click("Use agent guide");
  const prompt = screen.getByLabelText("Guide JSON");
  fireEvent.change(prompt, {
    target: {
      value: response({
        ...stop,
        summary: '<img src="x">',
        questions: ["https://example.invalid"],
      }),
    },
  });
  click("Preview guide");
  expect(screen.getByText('<img src="x">')).toBeTruthy();
  expect(document.querySelector("img,a")).toBeNull();
  expect(screen.queryByText("https://example.invalid")).toBeNull();
  click("Use guide");
  expect(screen.getByText("https://example.invalid")).toBeTruthy();
  expect(document.querySelector("img,a")).toBeNull();
  click("File order");
  expect(screen.queryByText("https://example.invalid")).toBeNull();
  expect(select).not.toHaveBeenCalled();
});
