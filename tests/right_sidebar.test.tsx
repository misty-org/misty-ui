import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Files, GitBranch, Plug } from "lucide-react";
import { RightSidebar } from "../src/layout/RightSidebar";

const panels = [
  { id: "files", label: "Files", icon: Files },
  { id: "source-control", label: "Source Control", icon: GitBranch },
  { id: "plugins", label: "Plugins", icon: Plug },
];

describe("RightSidebar", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <RightSidebar
        open={false}
        width={320}
        panels={panels}
        activePanelId="files"
        onSelectPanel={vi.fn()}
        onOpenChange={vi.fn()}
        onWidthChange={vi.fn()}
      >
        <div>Body</div>
      </RightSidebar>,
    );
    expect(container.firstChild).toBeNull();
  });

  it("switches panels and closes via controls", () => {
    const onSelectPanel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <RightSidebar
        open
        width={340}
        panels={panels}
        activePanelId="files"
        onSelectPanel={onSelectPanel}
        onOpenChange={onOpenChange}
        onWidthChange={vi.fn()}
      >
        <div>Files content</div>
      </RightSidebar>,
    );
    expect(screen.getByText("Files content")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Source Control" }));
    expect(onSelectPanel).toHaveBeenCalledWith("source-control");
    fireEvent.click(screen.getByRole("button", { name: "Close right sidebar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
