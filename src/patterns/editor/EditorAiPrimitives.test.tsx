import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../overlays/Tooltip";
import { EditorGhostSuggestion } from "./EditorGhostSuggestion";
import { EditorInlineEditBox } from "./EditorInlineEditBox";
import { EditorKeepUndoBar } from "./EditorKeepUndoBar";

afterEach(cleanup);

describe("Editor AI primitives", () => {
  it("renders EditorKeepUndoBar and triggers Keep/Undo actions", () => {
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

  it("renders EditorInlineEditBox and submits on Enter", () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(
      <EditorInlineEditBox
        value="Add error guard"
        onChange={() => undefined}
        selectionLabel="Lines 10–14"
        onCancel={onCancel}
        onSubmit={onSubmit}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Inline edit instruction" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledOnce();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("renders EditorGhostSuggestion text and Tab hint", () => {
    render(<EditorGhostSuggestion text="return null;" hint="Tab" />);
    expect(screen.getByText("return null;")).toBeTruthy();
    expect(screen.getByText("Tab")).toBeTruthy();
  });
});
