import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BrowserDisplayActions } from "../desktop/src/patterns/BrowserDisplayActions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../desktop/src/overlays/DropdownMenu";

afterEach(cleanup);

it("steps without dismissing the menu, resets zoom without touching other page settings, and keeps app chords free", async () => {
  const reset = vi.fn();
  const rotate = vi.fn();
  function Test() {
    const [zoom, setZoom] = useState("100");
    const stub = {
      value: "one",
      options: [{ value: "one", label: "Default" }],
      onChange: vi.fn(),
    };
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Options</DropdownMenuTrigger>
        <DropdownMenuContent>
          <BrowserDisplayActions
            zoom={{
              value: zoom,
              options: ["90", "100", "110"].map((value) => ({
                value,
                label: value + "%",
              })),
              onChange: setZoom,
            }}
            viewport={stub}
            appearance={stub}
            onResetZoom={() => setZoom("100")}
            onReset={reset}
            onRotate={rotate}
            onSettings={vi.fn()}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  render(<Test />);
  fireEvent.keyDown(screen.getByText("Options"), { key: "Enter" });
  const row = await screen.findByRole("menuitem", { name: "Site zoom (100%)" });
  fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(screen.getByText("110%")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Zoom in" }).hasAttribute("disabled"),
  ).toBe(true);
  fireEvent.keyDown(row, { key: "0" });
  expect(screen.getByText("100%")).toBeTruthy();
  fireEvent.keyDown(row, { key: "-", metaKey: true });
  expect(screen.getByText("100%")).toBeTruthy();
  fireEvent.keyDown(row, { key: "-" });
  expect(screen.getByText("90%")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reset site zoom" }));
  expect(screen.getByText("100%")).toBeTruthy();
  expect(reset).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Rotate"));
  expect(rotate).toHaveBeenCalledOnce();
});
