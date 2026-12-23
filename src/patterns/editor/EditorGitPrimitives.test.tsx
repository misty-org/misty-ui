import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../overlays/Tooltip";
import { EditorBlameMarker } from "./EditorBlameMarker";
import { EditorRebaseList, type EditorRebaseEntry } from "./EditorRebaseList";

afterEach(cleanup);

describe("Editor advanced Git primitives", () => {
  it("reorders commits in EditorRebaseList via move controls", () => {
    const entries: EditorRebaseEntry[] = [
      { sha: "aaa1111", shortSha: "aaa1111", subject: "First commit", action: "pick" },
      { sha: "bbb2222", shortSha: "bbb2222", subject: "Second commit", action: "pick" },
    ];
    const onChange = vi.fn();
    render(
      <TooltipProvider>
        <EditorRebaseList entries={entries} onChange={onChange} />
      </TooltipProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Move bbb2222 up" }));
    expect(onChange).toHaveBeenCalledWith([entries[1], entries[0]]);
  });

  it("renders EditorBlameMarker and triggers commit click", () => {
    const onSelect = vi.fn();
    render(
      <TooltipProvider>
        <EditorBlameMarker
          author="Sam"
          date="3h ago"
          shortSha="9c4d1e2"
          summary="Fix merge base"
          onSelect={onSelect}
        />
      </TooltipProvider>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalledOnce();
  });
});
