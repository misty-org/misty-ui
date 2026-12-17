import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmDeleteDialog, useConfirmDelete, type ConfirmDeleteOptions } from "./ConfirmDeleteDialog";

afterEach(cleanup);

function Controlled(props: Partial<ConfirmDeleteOptions> & { onOpenChange?: (open: boolean) => void; confirmDisabled?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <span data-testid="state">{open ? "open" : "closed"}</span>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={(next) => {
          props.onOpenChange?.(next);
          setOpen(next);
        }}
        title={props.title ?? 'Delete "Q3 notes"?'}
        what={props.what ?? "This can't be undone."}
        confirmLabel={props.confirmLabel}
        onConfirm={props.onConfirm}
        confirmDisabled={props.confirmDisabled}
      />
    </>
  );
}

describe("ConfirmDeleteDialog", () => {
  it("allows retry after a failed unlink under StrictMode", async () => {
    const unlink = vi.fn().mockRejectedValueOnce(new Error("Project changed")).mockResolvedValueOnce(undefined);
    render(
      <StrictMode>
        <Controlled confirmLabel="Unlink repository" onConfirm={unlink} />
      </StrictMode>,
    );
    const action = screen.getByRole("button", { name: "Unlink repository" });
    fireEvent.click(action);
    expect((await screen.findByRole("alert")).textContent).toBe("Project changed");
    fireEvent.click(action);
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("closed"));
    expect(unlink).toHaveBeenCalledTimes(2);
  });

  it("says what goes and closes once the delete is done", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<Controlled onConfirm={onConfirm} />);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog.textContent).toContain('Delete "Q3 notes"?');
    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("closed"));
  });

  it("closes on Cancel without deleting", () => {
    const onConfirm = vi.fn();
    render(<Controlled onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByTestId("state").textContent).toBe("closed");
  });

  it("closes on Escape", () => {
    render(<Controlled />);
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.getByTestId("state").textContent).toBe("closed");
  });

  it("keeps the dialog open and shows the error when the delete fails", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("The server said no")).mockResolvedValueOnce(undefined);
    render(<Controlled onConfirm={onConfirm} />);
    const remove = screen.getByRole("button", { name: "Delete" });
    await act(async () => {
      fireEvent.click(remove);
    });
    expect((await screen.findByRole("alert")).textContent).toBe("The server said no");
    expect(screen.getByTestId("state").textContent).toBe("open");
    expect(remove.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
    await act(async () => {
      fireEvent.click(remove);
    });
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("closed"));
  });

  it("falls back to plain words when the failure says nothing", async () => {
    render(<Controlled confirmLabel="Remove" onConfirm={() => Promise.reject("  ")} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    });
    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't remove. Try again.");
  });

  it("uses a thrown string as the message", async () => {
    render(<Controlled onConfirm={() => Promise.reject("Locked by Ana")} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    });
    expect((await screen.findByRole("alert")).textContent).toBe("Locked by Ana");
  });

  it("disables the buttons and refuses to close while the delete runs", async () => {
    let finish!: () => void;
    const onOpenChange = vi.fn();
    render(<Controlled onOpenChange={onOpenChange} onConfirm={() => new Promise<void>((resolve) => (finish = resolve))} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect((screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled).toBe(true));
    expect((screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => {
      finish();
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("keeps Delete off while confirmDisabled", () => {
    render(<Controlled confirmDisabled />);
    expect((screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

function HookHarness({ onResult, onConfirm }: { onResult: (value: boolean) => void; onConfirm?: () => Promise<void> }) {
  const { confirm, dialog } = useConfirmDelete();
  return (
    <>
      <button
        type="button"
        onClick={async () => onResult(await confirm({ title: "Delete the chat?", what: "It goes for good.", onConfirm }))}
      >
        Ask
      </button>
      {dialog}
    </>
  );
}

describe("useConfirmDelete", () => {
  it("resolves true once Delete is chosen", async () => {
    const onResult = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<HookHarness onResult={onResult} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    });
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("resolves true without an onConfirm", async () => {
    const onResult = vi.fn();
    render(<HookHarness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    });
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
  });

  it("resolves false when cancelled", async () => {
    const onResult = vi.fn();
    render(<HookHarness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it("resolves an earlier question false when a new one is asked", async () => {
    const results: boolean[] = [];
    let ask!: (options: ConfirmDeleteOptions) => Promise<boolean>;
    function Grab() {
      const { confirm, dialog } = useConfirmDelete();
      ask = confirm;
      return dialog;
    }
    render(<Grab />);
    let first!: Promise<boolean>;
    act(() => {
      first = ask({ title: "First?", what: "One." });
    });
    act(() => {
      void ask({ title: "Second?", what: "Two." }).then((value) => results.push(value));
    });
    expect(await first).toBe(false);
    expect(screen.getByRole("alertdialog").textContent).toContain("Second?");
  });

  it("resolves false when the component goes away", async () => {
    let ask!: (options: ConfirmDeleteOptions) => Promise<boolean>;
    function Grab() {
      const { confirm, dialog } = useConfirmDelete();
      ask = confirm;
      return dialog;
    }
    const { unmount } = render(<Grab />);
    let pending!: Promise<boolean>;
    act(() => {
      pending = ask({ title: "Gone?", what: "Bye." });
    });
    unmount();
    expect(await pending).toBe(false);
  });
});
