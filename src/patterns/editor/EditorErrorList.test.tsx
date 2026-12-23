import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../overlays/Tooltip";
import { EditorErrorList, type EditorDiagnosticItem } from "./EditorErrorList";

afterEach(cleanup);

const ITEMS: EditorDiagnosticItem[] = [
  {
    id: "e1",
    path: "src/app.ts",
    line: 12,
    column: 4,
    severity: "error",
    message: "Cannot find name 'foo'.",
    source: "ts",
    code: "TS2304",
  },
  {
    id: "w1",
    path: "src/app.ts",
    line: 20,
    column: 2,
    severity: "warning",
    message: "Unused import 'bar'.",
    source: "ts",
  },
];

describe("EditorErrorList", () => {
  it("groups diagnostics by file, filters by severity, and invokes onSelect", () => {
    const onSelect = vi.fn();
    render(
      <TooltipProvider>
        <EditorErrorList items={ITEMS} onSelect={onSelect} />
      </TooltipProvider>,
    );
    expect(screen.getByText("src/app.ts")).toBeTruthy();
    expect(screen.getByText("Cannot find name 'foo'.")).toBeTruthy();
    expect(screen.getByText("Unused import 'bar'.")).toBeTruthy();

    fireEvent.click(screen.getByText("Cannot find name 'foo'."));
    expect(onSelect).toHaveBeenCalledWith(ITEMS[0]);

    fireEvent.click(screen.getByRole("radio", { name: "Errors (1)" }));
    expect(screen.getByText("Cannot find name 'foo'.")).toBeTruthy();
    expect(screen.queryByText("Unused import 'bar'.")).toBeNull();
  });

  it("shows empty state when there are no problems", () => {
    render(
      <TooltipProvider>
        <EditorErrorList items={[]} onSelect={() => undefined} />
      </TooltipProvider>,
    );
    expect(screen.getByText("No problems")).toBeTruthy();
  });
});
