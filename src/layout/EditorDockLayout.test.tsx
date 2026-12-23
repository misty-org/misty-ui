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

/** Fields the test types into, so a rebuilt block or code surface shows up as lost text. */
function Dock({ areas }: { areas: EditorDockAreas<Block> }) {
  const field = (label: string) => <input aria-label={label} />;
  return (
    <TooltipProvider>
      <EditorDockLayout<Block>
        areas={areas}
        blocks={{
          files: { id: "files", name: "Files", icon: FolderOpen, content: field("files") },
          terminal: {
            id: "terminal",
            name: "Terminal",
            icon: SquareTerminal,
            content: field("terminal"),
          },
          agent: { id: "agent", name: "Agent", icon: MessageCircle, content: field("agent") },
        }}
        center={field("code")}
      />
    </TooltipProvider>
  );
}

describe("EditorDockLayout", () => {
  it.each<[string, EditorDockAreas<Block>]>([
    ["hiding the left area", { left: [], right: ["agent"], top: [], bottom: ["terminal"] }],
    ["hiding the bottom area", { left: ["files"], right: ["agent"], top: [], bottom: [] }],
    ["stacking", { left: [], right: ["files", "agent"], top: [], bottom: ["terminal"] }],
    ["moving the block", { left: ["files", "agent"], right: [], top: [], bottom: ["terminal"] }],
    ["adding an area", { left: ["files"], right: [], top: ["agent"], bottom: ["terminal"] }],
  ])("keeps what was typed when %s", (_, next) => {
    const view = render(
      <Dock areas={{ left: ["files"], right: ["agent"], top: [], bottom: ["terminal"] }} />,
    );
    const agent = screen.getByLabelText<HTMLInputElement>("agent");
    const code = screen.getByLabelText<HTMLInputElement>("code");
    fireEvent.change(agent, { target: { value: "half a message" } });
    fireEvent.change(code, { target: { value: "half a line" } });
    view.rerender(<Dock areas={next} />);
    expect(screen.getByLabelText("agent")).toBe(agent);
    expect(screen.getByLabelText("code")).toBe(code);
    expect(agent.value).toBe("half a message");
    expect(code.value).toBe("half a line");
    expect(agent.isConnected).toBe(true);
  });

  it("takes new sizes without rebuilding", () => {
    const areas: EditorDockAreas<Block> = { left: ["files"], right: [], top: [], bottom: [] };
    const dock = (left: number) => (
      <TooltipProvider>
        <EditorDockLayout<Block>
          areas={areas}
          sizes={{ left }}
          blocks={{ files: { id: "files", name: "Files", icon: FolderOpen, content: null } }}
          center={null}
        />
      </TooltipProvider>
    );
    const view = render(dock(40));
    view.rerender(dock(20));
    const pane = view.container.querySelector<HTMLElement>("[data-panel-id=editor-dock-left]");
    expect(Number(pane?.dataset.panelSize)).toBeCloseTo(20, 0);
  });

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
