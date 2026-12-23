import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FileDiff, FolderOpen, MessageCircle, SquareTerminal } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../overlays/Tooltip";
import { EditorDockLayout, type EditorDockAreas } from "./EditorDockLayout";

afterEach(cleanup);

type Block = "files" | "changes" | "terminal" | "agent";

function renderDock(
  areas: EditorDockAreas<Block>,
  handlers: {
    onCloseBlock?: (id: Block) => void;
    onMoveBlock?: (id: Block, side: "left" | "right" | "top" | "bottom") => void;
  } = {},
) {
  return render(
    <TooltipProvider>
      <EditorDockLayout<Block>
        areas={areas}
        onCloseBlock={handlers.onCloseBlock}
        onMoveBlock={handlers.onMoveBlock}
        blocks={{
          files: { id: "files", name: "Files", icon: FolderOpen, content: <div>Tree body</div> },
          changes: {
            id: "changes",
            name: "Changes",
            icon: FileDiff,
            content: <div>Changes body</div>,
          },
          terminal: {
            id: "terminal",
            name: "Terminal",
            icon: SquareTerminal,
            content: <div>Terminal body</div>,
          },
          agent: {
            id: "agent",
            name: "Agent",
            icon: MessageCircle,
            content: <div>Agent body</div>,
          },
        }}
        center={<div>Center editor</div>}
      />
    </TooltipProvider>,
  );
}

describe("EditorDockLayout", () => {
  it("renders all four areas around the center surface", () => {
    renderDock({
      left: ["files"],
      right: ["agent"],
      top: ["changes"],
      bottom: ["terminal"],
    });
    expect(screen.getByText("Center editor")).toBeTruthy();
    expect(screen.getByText("Tree body")).toBeTruthy();
    expect(screen.getByText("Agent body")).toBeTruthy();
    expect(screen.getByText("Changes body")).toBeTruthy();
    expect(screen.getByText("Terminal body")).toBeTruthy();
  });

  it("closes a block when its close button is pressed", () => {
    const onCloseBlock = vi.fn();
    renderDock({ left: ["files"], right: [], top: [], bottom: [] }, { onCloseBlock });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onCloseBlock).toHaveBeenCalledWith("files");
  });

  it("omits side areas when empty", () => {
    renderDock({ left: [], right: [], top: [], bottom: [] });
    expect(screen.getByText("Center editor")).toBeTruthy();
    expect(screen.queryByText("Tree body")).toBeNull();
    expect(screen.queryByRole("separator")).toBeNull();
  });
});
