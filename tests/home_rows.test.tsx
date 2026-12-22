import { cleanup,render,screen } from "@testing-library/react";
import { afterEach,describe,expect,it } from "vitest";
import { ComputerRow, TooltipProvider } from "../src";

afterEach(cleanup);

describe("ComputerRow", () => {
  it("marks an online computer and lists what runs on it", () => {
    render(
      <TooltipProvider>
        <ComputerRow platform="mac" name="MacBook Pro" line="Main computer">
          <span>Pricing audit</span>
        </ComputerRow>
      </TooltipProvider>,
    );
    expect(screen.getByRole("img", { name: "Online" })).toBeTruthy();
    expect(
      screen.getByRole("group", { name: "On MacBook Pro" }).textContent,
    ).toBe("Pricing audit");
  });

  it("shows no mark and dims while asleep", () => {
    const { container } = render(
      <TooltipProvider>
        <ComputerRow platform="windows" name="Studio PC" line="Asleep" asleep />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("img", { name: "Online" })).toBeNull();
    expect(
      container.querySelector('[data-slot="computer-row"]')?.className,
    ).toContain("opacity-55");
    expect(screen.queryByRole("group")).toBeNull();
  });
});
