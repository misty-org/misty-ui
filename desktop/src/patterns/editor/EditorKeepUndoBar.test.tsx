import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../overlays/Tooltip";
import { EditorKeepUndoBar } from "./EditorKeepUndoBar";

afterEach(cleanup);

describe("EditorKeepUndoBar", () => {
  it("triggers Keep/Undo actions", () => {
    const onUndoAll = vi.fn();
    const onKeepAll = vi.fn();
    render(
      <TooltipProvider>
        <EditorKeepUndoBar
          label="src/auth.ts"
          count={2}
          current={1}
          onUndoAll={onUndoAll}
          onKeepAll={onKeepAll}
        />
      </TooltipProvider>,
    );
    expect(screen.getByText("Review edits in src/auth.ts")).toBeTruthy();
    expect(screen.getByText("1 of 2 changes")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo all" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep all" }));
    expect(onUndoAll).toHaveBeenCalledOnce();
    expect(onKeepAll).toHaveBeenCalledOnce();
  });

  it("says when a whole file is new", () => {
    render(
      <EditorKeepUndoBar count={0} summary="New file" onUndoAll={vi.fn()} onKeepAll={vi.fn()} />,
    );
    expect(screen.getByText("New file")).toBeTruthy();
    expect(screen.queryByText("0 changes")).toBeNull();
  });
});
