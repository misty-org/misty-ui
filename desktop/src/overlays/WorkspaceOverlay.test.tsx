import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkspaceOverlay } from "./WorkspaceOverlay";

afterEach(cleanup);

function Harness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Settings
      </button>
      <WorkspaceOverlay
        open={open}
        ariaLabel="Settings"
        size="compact"
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      >
        <input aria-label="Name" />
      </WorkspaceOverlay>
    </>
  );
}

describe("WorkspaceOverlay", () => {
  it("draws nothing while closed", () => {
    render(<WorkspaceOverlay open={false} ariaLabel="Settings" onClose={vi.fn()}>x</WorkspaceOverlay>);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens as a modal dialog and closes on Escape, giving focus back", () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Settings" });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole("dialog", { name: "Settings" }).getAttribute("aria-modal")).toBe("true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("leaves an Escape something inside already handled", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const field = screen.getByRole("textbox", { name: "Name" });
    field.addEventListener("keydown", (event) => event.preventDefault());
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on a press on the backdrop, not on the panel", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.pointerDown(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole("presentation"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
