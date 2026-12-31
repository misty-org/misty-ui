import { useState } from "react";
import { afterEach, beforeEach, beforeAll, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { WorkspaceDataset } from "../desktop/src/navigation/workspaces/csv/WorkspaceDataset";
import {
  parseCsvTextDocument,
  mutateCsvTextDocument,
} from "../desktop/src/navigation/workspaces/csv/csvTextDocument";
import { menuClosed } from "./menuClosed";

const save = vi.fn();
const update = vi.fn();
const data = 'name,age\r\n"Kara",12\nFin,2\r\nTea,3';
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => undefined;
  Element.prototype.releasePointerCapture ??= () => undefined;
});
beforeEach(() => vi.resetAllMocks());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function Harness({
  source = data,
  path = "data.csv",
  active = true,
}: {
  source?: string;
  path?: string;
  active?: boolean;
}) {
  const [table, setTable] = useState(true);
  const [content, setContent] = useState(source);
  return (
    <WorkspaceDataset
      path={path}
      content={content}
      table={table}
      source={<output>{content}</output>}
      dirty={source !== content}
      saving={false}
      active={active}
      onChange={(value) => {
        setContent(value);
        update(value);
        return true;
      }}
      onTableChange={setTable}
      onSave={async () => save(content)}
    />
  );
}
const grid = () => screen.getByRole("grid", { name: "CSV editor" });
const cell = (row: number, column: number) =>
  grid().querySelector(
    '[data-csv-row="' + row + '"][data-csv-column="' + column + '"]',
  ) as HTMLElement;
const select = (row: number, column: number, shift = false) => {
  fireEvent.pointerDown(cell(row, column), { button: 0, shiftKey: shift });
  fireEvent.pointerUp(window);
};
const key = (name: string, other: KeyboardEventInit = {}) =>
  fireEvent.keyDown(grid(), { key: name, ...other });
const btn = (name: string) => screen.getByRole("button", { name });
const action = async (name: string, label: string) => {
  fireEvent.keyDown(btn(name), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: label }));
  await menuClosed();
};

it("edits cells, escapes changes and keeps the committed raw bytes in both views", async () => {
  render(<Harness />);
  expect(grid().getAttribute("aria-rowcount")).toBe("4");
  fireEvent.doubleClick(cell(1, 0));
  const input = screen.getByLabelText("Edit row 2, column 1");
  fireEvent.change(input, { target: { value: 'A,"B"' } });
  const expected = data.replace('"Kara"', '"A,""B"""');
  expect(update).toHaveBeenLastCalledWith(expected);
  fireEvent.keyDown(input, { key: "Tab" });
  expect(cell(1, 1).getAttribute("data-active")).toBe("true");
  key("F2");
  const number = screen.getByLabelText("Edit row 2, column 2");
  fireEvent.change(number, { target: { value: "new" } });
  fireEvent.keyDown(number, { key: "Escape" });
  expect(cell(1, 1).textContent).toBe("12");
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("radio", { name: "Source" }));
  expect(screen.getByRole("status").textContent).toBe(expected);
  fireEvent.click(screen.getByRole("radio", { name: "Table" }));
  key("s", { ctrlKey: true });
  expect(save).toHaveBeenCalledExactlyOnceWith(expected);
});

it("maps sorted, filtered edits to the original row, preserving file order", async () => {
  render(<Harness />);
  select(1, 1);
  await action("Sort", "Sort ascending");
  expect(cell(1, 0).textContent).toBe("Fin");
  fireEvent.change(screen.getByLabelText("Filter rows"), {
    target: { value: "tea" },
  });
  expect(cell(1, 0).textContent).toBe("Tea");
  expect(update).not.toHaveBeenCalled();
  fireEvent.doubleClick(cell(1, 0));
  const input = screen.getByLabelText("Edit row 2, column 1");
  fireEvent.change(input, { target: { value: "Ice" } });
  expect(input.isConnected).toBe(true);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(update).toHaveBeenLastCalledWith(data.replace("Tea", "Ice"));
  expect(grid().getAttribute("aria-rowcount")).toBe("1");
  expect(save).not.toHaveBeenCalled();
});

it("supports range fill, copy, and scoped paste without executing formula-like data", () => {
  render(<Harness source={"A\tB\n1\t2\n3\t4"} path="items.TSV" />);
  select(1, 0);
  key("ArrowDown", { shiftKey: true });
  key("ArrowRight", { shiftKey: true });
  const paste = (text: string) =>
    fireEvent.paste(grid(), {
      clipboardData: { types: ["text/plain"], getData: () => text },
    });
  paste("=2+3");
  expect(update).toHaveBeenLastCalledWith("A\tB\n=2+3\t=2+3\n=2+3\t=2+3");
  const setData = vi.fn();
  fireEvent.copy(grid(), { clipboardData: { setData } });
  expect(setData).toHaveBeenCalledWith("text/plain", "=2+3\t=2+3\n=2+3\t=2+3");
  paste("1\t2\t3");
  expect(screen.getByRole("alert").textContent).toMatch(/exceeds the table/);
  expect(update).toHaveBeenCalledOnce();
});

it("preserves the selected rectangle through column moves, edits structure and can start an empty table", async () => {
  render(<Harness source="" />);
  await action("Columns", "Column before");
  await action("Rows", "Row below");
  await action("Columns", "Column after");
  expect(cell(0, 0).textContent).toBe("Column 1");
  select(0, 0);
  await action("Columns", "Move right");
  expect(cell(0, 1).textContent).toBe("Column 1");
  expect(cell(0, 1).getAttribute("aria-selected")).toBe("true");
  await action("Columns", "Delete columns");
  expect(grid().getAttribute("aria-colcount")).toBe("2");
  select(1, 0);
  await action("Rows", "Delete rows");
  expect(update).toHaveBeenLastCalledWith("Column 2");
});

it("invalidates a delayed clipboard read after the selected cell changes", async () => {
  let finish!: (text: string) => void;
  vi.stubGlobal("navigator", {
    ...navigator,
    clipboard: {
      readText: () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    },
  });
  render(<Harness />);
  select(1, 0);
  fireEvent.click(btn("Paste"));
  await waitFor(() => expect(finish).toBeTypeOf("function"));
  select(2, 0);
  await act(async () => finish("private"));
  expect(update).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toMatch(/changed before paste/);
});

it("limits mounted rows, resizes and resets columns, switches delimiters and blocks oversized output", async () => {
  const source =
    "a;b\n" +
    Array.from({ length: 250 }, (_, index) => index + ";next").join("\n");
  render(<Harness source={source} />);
  expect(grid().getAttribute("aria-rowcount")).toBe("251");
  expect(screen.getAllByRole("row").length).toBeLessThan(100);
  const resize = screen.getByRole("separator", { name: "Resize column 1" });
  const width = Number(resize.getAttribute("aria-valuenow"));
  fireEvent.keyDown(resize, { key: "ArrowRight" });
  expect(Number(resize.getAttribute("aria-valuenow"))).toBe(width + 8);
  fireEvent.keyDown(resize, { key: "Home" });
  expect(Number(resize.getAttribute("aria-valuenow"))).toBe(width);
  fireEvent.click(screen.getByRole("combobox", { name: "Delimiter" }));
  fireEvent.click(await screen.findByRole("option", { name: "Comma (,)" }));
  expect(grid().getAttribute("aria-colcount")).toBe("2");
  expect(update).not.toHaveBeenCalled();
  const ragged = parseCsvTextDocument(
    ",".repeat(4095) + "\n" + "1\n".repeat(512),
    ",",
  );
  expect(() =>
    mutateCsvTextDocument(ragged, { kind: "move-column", from: 0, to: 1 }),
  ).toThrow(/too many cells/);
});

it("lets Tab leave either grid boundary and navigates the whole document with modified Home / End", () => {
  render(<Harness />);
  select(1, 0);
  key("End", { ctrlKey: true });
  expect(cell(3, 1).getAttribute("data-active")).toBe("true");
  expect(key("Tab")).toBe(true);
  key("Home", { metaKey: true });
  expect(cell(0, 0).getAttribute("data-active")).toBe("true");
  expect(key("Tab", { shiftKey: true })).toBe(true);
  expect(key("Tab")).toBe(false);
  expect(cell(0, 1).getAttribute("data-active")).toBe("true");
});

it("refuses far-column fills in a ragged table before padding beyond the budget", () => {
  const ragged = parseCsvTextDocument(
    ",".repeat(4095) + "\n" + "a\n".repeat(500),
    ",",
  );
  expect(() =>
    mutateCsvTextDocument(ragged, {
      kind: "cells",
      edits: Array.from({ length: 500 }, (_, index) => ({
        row: index + 1,
        column: 4095,
        value: "one",
      })),
    }),
  ).toThrow(/too many cells/);
});

it("keeps the last valid buffer and reports out-of-budget or binary cells", async () => {
  render(<Harness />);
  fireEvent.doubleClick(cell(1, 0));
  const input = screen.getByLabelText("Edit row 2, column 1");
  fireEvent.change(input, { target: { value: "allowed" } });
  fireEvent.change(input, { target: { value: "too\0much" } });
  expect(screen.getByRole("alert").textContent).toContain("binary");
  fireEvent.change(input, { target: { value: "é".repeat(512 * 1024) } });
  expect(screen.getByRole("alert").textContent).toMatch(
    /too large|below 1 MiB/,
  );
  expect(update).toHaveBeenCalledExactlyOnceWith(
    data.replace("Kara", "allowed"),
  );
  expect(save).not.toHaveBeenCalled();
});
