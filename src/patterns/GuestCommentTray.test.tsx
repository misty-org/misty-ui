import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { TooltipProvider } from "../overlays/Tooltip";
import { GuestCommentTray, type GuestCommentEntry } from "./GuestCommentTray";

afterEach(cleanup);
const comment: GuestCommentEntry = {
  id: "one",
  name: "Guest (Sam)",
  text: "/test\n<img src=https://example.invalid>",
  status: "pending",
};
function draw(messages = [comment], issue?: string) {
  const onResolve = vi.fn(() => issue);
  const onReturnToDraft = vi.fn();
  render(
    <TooltipProvider>
      <GuestCommentTray
        messages={messages}
        onResolve={onResolve}
        onReturnToDraft={onReturnToDraft}
      />
    </TooltipProvider>,
  );
  return { onResolve, onReturnToDraft };
}
it("shows only the count before review and displays guest text without opening links", async () => {
  const { onResolve, onReturnToDraft } = draw();
  expect(screen.queryByText(/img src/)).toBeNull();
  fireEvent.click(screen.getByText("Review"));
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByText("Close")),
  );
  expect(screen.getByText(/img src/).textContent).toBe(comment.text);
  expect(document.querySelector("img,a")).toBeNull();
  expect(onResolve).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Quote in draft"));
  expect(onResolve).toHaveBeenCalledWith(comment, "quote");
  await waitFor(() => expect(onReturnToDraft).toHaveBeenCalledOnce());
});
it("keeps resolved messages separate and restores only the requested one", () => {
  const old: GuestCommentEntry = {
    ...comment,
    id: "old",
    text: "old",
    status: "dismissed",
  };
  const { onResolve } = draw([comment, old]);
  fireEvent.click(screen.getByText("Review"));
  expect(screen.queryByText("old")).toBeNull();
  fireEvent.click(screen.getByText("Reviewed (1)"));
  fireEvent.click(screen.getByText("Restore"));
  expect(onResolve).toHaveBeenCalledWith(old, "restore");
});
it("preserves review on error and closes without quoting", () => {
  const { onResolve, onReturnToDraft } = draw([comment], "Draft changed.");
  fireEvent.click(screen.getByText("Review"));
  fireEvent.click(screen.getByText("Dismiss"));
  expect(screen.getByRole("alert").textContent).toBe("Draft changed.");
  expect(onResolve).toHaveBeenCalledWith(comment, "dismiss");
  fireEvent.click(screen.getByText("Close"));
  expect(onResolve).toHaveBeenCalledOnce();
  expect(onReturnToDraft).not.toHaveBeenCalled();
});
it("requires opening and selecting individual files before including their text", () => {
  const files = [
    { name: "One.txt", text: "<img src=file:preview>" },
    { name: "Two.txt", text: "other" },
  ];
  const entry = { ...comment, files };
  const { onResolve } = draw([entry]);
  fireEvent.click(screen.getByText("Review"));
  expect(screen.queryByText(files[0].text)).toBeNull();
  fireEvent.click(screen.getByText(files[0].name));
  expect(screen.getByText(files[0].text)).toBeTruthy();
  expect(document.querySelector("img,a")).toBeNull();
  fireEvent.click(screen.getByLabelText("Include One.txt in quote"));
  fireEvent.click(screen.getByText("Quote with selected files"));
  expect(onResolve).toHaveBeenCalledWith(entry, "quote", [files[0]]);
});
