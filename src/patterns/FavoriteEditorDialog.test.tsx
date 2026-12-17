import {
  cleanup,
  render,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { FavoriteEditorDialog } from "./FavoriteEditorDialog";
afterEach(cleanup);
const input = () => ({
  editors: [
    { value: "cursor", label: "Cursor" },
    { value: "zed", label: "Zed" },
  ],
  selected: "cursor",
  path: "/demo/<img src=external>",
  loading: false,
  opening: false,
  onSelect: vi.fn(),
  onOpen: vi.fn(),
  onClose: vi.fn(),
});
const button = (name: string) => screen.getByRole("button", { name });
it("shows the literal checkout with focus on Cancel and requires a separate Open", async () => {
  const props = input();
  const { rerender } = render(<FavoriteEditorDialog {...props} />);
  await waitFor(() => expect(document.activeElement).toBe(button("Cancel")));
  expect(screen.getByText(props.path)).toBeTruthy();
  expect(screen.queryByRole("img")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "Zed" }));
  expect(props.onSelect).toHaveBeenCalledWith("zed");
  expect(props.onOpen).not.toHaveBeenCalled();
  rerender(<FavoriteEditorDialog {...props} selected="zed" />);
  fireEvent.click(button("Open in Zed"));
  expect(props.onOpen).toHaveBeenCalledOnce();
  rerender(<FavoriteEditorDialog {...props} selected="zed" opening />);
  fireEvent.click(button("Open in Zed"));
  expect(props.onOpen).toHaveBeenCalledOnce();
});
it("does not open a missing, unverified or failed destination", () => {
  const props = input();
  const view = render(<FavoriteEditorDialog {...props} loading />);
  fireEvent.click(button("Open in Cursor"));
  view.rerender(<FavoriteEditorDialog {...props} selected="unavailable" />);
  fireEvent.click(button("Open"));
  view.rerender(<FavoriteEditorDialog {...props} error="Check the editor" />);
  expect(screen.getByRole("alert").textContent).toBe("Check the editor");
  fireEvent.click(button("Open in Cursor"));
  expect(props.onOpen).not.toHaveBeenCalled();
});
