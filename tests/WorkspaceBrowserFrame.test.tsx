import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createRef } from "react";
import { WorkspaceBrowserFrame } from "../desktop/src/navigation/workspaces/WorkspaceBrowserFrame";
import { menuClosed } from "./menuClosed";

afterEach(cleanup);

it("caps actual page geometry to the chosen preset and keeps the inspector accessible", async () => {
  const host = createRef<HTMLDivElement>();
  const inspect = vi.fn();
  render(
    <WorkspaceBrowserFrame
      host={host}
      origin="http://localhost:4321"
      navigation={null}
      presented
      disabled={false}
      onBack={vi.fn()}
      onCopy={vi.fn()}
      onOpenInspector={inspect}
      onPath={() => true}
    />,
  );
  const open = () =>
    fireEvent.keyDown(screen.getByRole("button", { name: "Preview options" }), {
      key: "Enter",
    });
  open();
  const toggle = await screen.findByRole("menuitem", {
    name: "Viewport size",
  });
  fireEvent.keyDown(toggle, { key: "ArrowRight" });
  fireEvent.click(
    await screen.findByRole("menuitemradio", { name: "Mobile M (375 × 667)" }),
  );
  expect(host.current?.style.maxWidth).toBe("375px");
  expect(host.current?.style.maxHeight).toBe("667px");
  await menuClosed();
  open();
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Open port" }),
  );
  expect(inspect).toHaveBeenCalledOnce();
});

it("keeps recent entries on this port only, without queries, hashes, rejected addresses or storage", () => {
  const store = vi.spyOn(Storage.prototype, "setItem");
  const submit = vi.fn((value: string) => value.startsWith("/"));
  const frame = (origin: string) => (
    <WorkspaceBrowserFrame
      host={createRef<HTMLDivElement>()}
      origin={origin}
      navigation={null}
      presented
      disabled={false}
      onBack={vi.fn()}
      onCopy={vi.fn()}
      onPath={submit}
    />
  );
  const pane = render(frame("http://localhost:3000"));
  const field = screen.getByLabelText("Open path on this port");
  const enter = (value: string) => {
    fireEvent.change(field, { target: { value } });
    fireEvent.keyDown(field, { key: "Enter" });
  };
  const recent = () =>
    fireEvent.click(screen.getByRole("button", { name: "Recent paths" }));
  enter("invalid");
  expect((field as HTMLInputElement).value).toBe("invalid");
  enter("/docs?a=sensitive#private");
  enter("/guide");
  enter("/docs");
  recent();
  expect(screen.getAllByRole("option").map((el) => el.textContent)).toEqual([
    "/docs",
    "/guide",
  ]);
  expect(document.body.textContent).not.toContain("sensitive");
  expect(document.body.textContent).not.toContain("private");
  fireEvent.keyDown(field, { key: "ArrowDown" });
  fireEvent.keyDown(field, { key: "Delete", shiftKey: true });
  expect(screen.queryByText("/docs")).toBeNull();
  fireEvent.keyDown(field, { key: "Enter" });
  expect(submit).toHaveBeenLastCalledWith("/guide");
  recent();
  fireEvent.click(screen.getByRole("button", { name: "Clear list" }));
  expect(screen.getByText("No recent paths")).toBeTruthy();
  fireEvent.keyDown(field, { key: "Escape" });
  enter("/private/path");
  pane.rerender(frame("http://localhost:4000"));
  recent();
  expect(screen.getByText("No recent paths")).toBeTruthy();
  expect(store).not.toHaveBeenCalled();
  store.mockRestore();
});

it("opens the selected server root without accepting a new destination", async () => {
  const submit = vi.fn(() => true);
  render(
    <WorkspaceBrowserFrame
      host={createRef<HTMLDivElement>()}
      origin="http://localhost:3456"
      navigation={null}
      presented
      disabled={false}
      onBack={vi.fn()}
      onCopy={vi.fn()}
      onPath={submit}
    />,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: "Preview options" }), {
    key: "Enter",
  });
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Open root" }),
  );
  expect(submit).toHaveBeenCalledExactlyOnceWith("/");
});

it("labels the isolated page and offers a manual reload only while it is active", async () => {
  const reload = vi.fn();
  const frame = (active: boolean) => (
    <WorkspaceBrowserFrame
      host={createRef<HTMLDivElement>()}
      origin="http://localhost:3456"
      active={active}
      navigation={null}
      waiting={{ host: "localhost:3456", onReload: reload }}
      presented
      disabled={false}
      onBack={vi.fn()}
      onCopy={vi.fn()}
      onPath={vi.fn()}
    />
  );
  const { rerender } = render(frame(false));
  expect(screen.queryByRole("status")).toBeNull();
  rerender(frame(true));
  expect(screen.getByRole("status").textContent).toContain(
    "Waiting for localhost:3456",
  );
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Reload" }));
  expect(reload).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole("button", { name: "Preview options" }), {
    key: "Enter",
  });
  expect(await screen.findByText("Local preview")).toBeTruthy();
  expect(screen.getByText("This server only")).toBeTruthy();
});
