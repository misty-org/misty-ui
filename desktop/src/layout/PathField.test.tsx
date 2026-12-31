import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Folder } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PathField, type PathFieldSegment } from "./PathField";

afterEach(cleanup);

function segments(open = vi.fn()): PathFieldSegment[] {
  return [
    { id: "users", icon: Folder, label: "Users", onSelect: () => open("users") },
    { label: "ana", onSelect: () => open("ana") },
    { label: "Documents" },
  ];
}

describe("PathField", () => {
  it("opens a folder when its segment is pressed and marks the open one", () => {
    const open = vi.fn();
    render(<PathField label="Path" segments={segments(open)} />);
    const path = screen.getByRole("group", { name: "Path" });
    expect(path.textContent).toBe("UsersanaDocuments");
    fireEvent.click(screen.getByRole("button", { name: "ana" }));
    expect(open).toHaveBeenCalledWith("ana");
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("tells a press with a key held or the middle button from a plain one", () => {
    const pressed = vi.fn();
    render(
      <PathField
        label="Path"
        segments={[{ label: "ana", onSelect: (event) => pressed(event.metaKey, event.button) }]}
      />,
    );
    const folder = screen.getByRole("button", { name: "ana" });
    const aux = (button: number) =>
      fireEvent(folder, new MouseEvent("auxclick", { bubbles: true, button }));
    fireEvent.click(folder);
    fireEvent.click(folder, { metaKey: true });
    aux(1);
    aux(2);
    expect(pressed.mock.calls).toEqual([
      [false, 0],
      [true, 0],
      [false, 1],
    ]);
  });

  it("marks the last folder as the current location when it opens", () => {
    render(
      <PathField
        label="Path"
        segments={[
          { label: "Users", onSelect: vi.fn() },
          { label: "ana", onSelect: vi.fn() },
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: "ana" }).getAttribute("aria-current")).toBe("location");
    expect(screen.getByRole("button", { name: "Users" }).hasAttribute("aria-current")).toBe(false);
  });

  it("can't be typed into without onSubmit", () => {
    render(<PathField label="Path" segments={segments()} />);
    fireEvent.click(screen.getByRole("group", { name: "Path" }));
    fireEvent.doubleClick(screen.getByRole("group", { name: "Path" }));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("turns into a text box on a click on its empty part and goes to the typed path on Enter", () => {
    const onSubmit = vi.fn();
    render(<PathField label="Path" segments={segments()} value="/Users/ana/Documents" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("group", { name: "Path" }));
    const box = screen.getByRole("textbox", { name: "Path" }) as HTMLInputElement;
    expect(box.value).toBe("/Users/ana/Documents");
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: "  /tmp  " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("/tmp");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("doesn't start typing on a click on a segment", () => {
    const onSubmit = vi.fn();
    render(<PathField label="Path" segments={segments()} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: "Users" }));
    fireEvent.doubleClick(screen.getByRole("button", { name: "Users" }));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("starts typing on a double-click and submits nothing when empty", () => {
    const onSubmit = vi.fn();
    render(<PathField label="Path" segments={segments()} onSubmit={onSubmit} placeholder="Go to" />);
    fireEvent.doubleClick(screen.getByText("Documents"));
    const box = screen.getByPlaceholderText("Go to");
    fireEvent.change(box, { target: { value: "   " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Path" })).toBeTruthy();
  });

  it("puts the path back on Escape or when the box loses focus", () => {
    const onSubmit = vi.fn();
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <PathField label="Path" segments={segments()} value="/a" onSubmit={onSubmit} />
      </div>,
    );
    fireEvent.click(screen.getByRole("group", { name: "Path" }));
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "a" });
    expect(screen.getByRole("textbox")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(outer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("group", { name: "Path" }));
    fireEvent.blur(screen.getByRole("textbox"));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts typing when editRequest changes to a new value", () => {
    const props = { label: "Path", segments: segments(), value: "/b", onSubmit: vi.fn(), framed: true };
    const { rerender } = render(<PathField {...props} editRequest={1} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    rerender(<PathField {...props} editRequest={1} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    rerender(<PathField {...props} editRequest={2} />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("/b");
  });
});
