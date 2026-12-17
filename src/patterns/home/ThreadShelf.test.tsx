import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ThreadShelf } from "./ThreadShelf";

function Example({ group = false }) {
  const [open, setOpen] = useState(false);
  return (
    <ThreadShelf
      title={group ? "Launch" : "Working"}
      kind={group ? "group" : "working"}
      count={3}
      open={open}
      onOpenChange={setOpen}
      state={group ? "waiting" : "working"}
      wakeHint={group ? "Snoozed until tomorrow" : undefined}
    >
      <span>Build docs</span>
    </ThreadShelf>
  );
}
afterEach(cleanup);
it("exposes an accessible working count without repeating its state and keeps focus while folding", () => {
  render(<Example />);
  const heading = screen.getByRole("button", { name: "Working 3" });
  const content = document.getElementById(
    heading.getAttribute("aria-controls")!,
  );
  expect(content?.hidden).toBe(true);
  heading.focus();
  fireEvent.click(heading);
  expect(content?.hidden).toBe(false);
  expect(screen.getByText("Build docs")).toBeTruthy();
  fireEvent.click(heading);
  expect(document.activeElement).toBe(heading);
  expect(screen.queryByText("Build docs")).toBeNull();
  expect(heading.getAttribute("aria-expanded")).toBe("false");
});
it("surfaces a pending request and a shared wake time while a label is collapsed", () => {
  render(<Example group />);
  expect(screen.getByRole("group", { name: "Launch" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Waiting for you" })).toBeTruthy();
  expect(screen.getByText("Snoozed until tomorrow")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Launch 3/ }));
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("Build docs")).toBeTruthy();
});
