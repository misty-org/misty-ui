import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BotCard, type BotCardProps } from "../src";

afterEach(cleanup);

const baseProps: BotCardProps = {
  name: "Release Bot",
  jobSummary: "Prepares release notes and checks CI before tagging.",
  permissionMode: "approved_ahead",
  defaultDevice: "MacBook Pro",
  usualSpace: "Engineering",
  siteScope: "my_sites",
  listedSites: ["github.com", "docs.mistysys.com"],
  folders: ["/Users/ana/code/misty"],
  teams: ["Website"],
  dailyLimit: { workingTime: "2 hours", dollars: "$15" },
  automationsSummary: "Weekdays at 09:00",
  signature: {
    version: 3,
    signerDevice: "MacBook Pro",
    status: "signed",
  },
};

describe("BotCard", () => {
  it("renders Bot summary fields, signature provenance, and places Confirm on the right", () => {
    const onCancel = vi.fn();
    const onEdit = vi.fn();
    const onConfirm = vi.fn();

    render(
      <BotCard
        {...baseProps}
        onCancel={onCancel}
        onEdit={onEdit}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("Release Bot")).toBeTruthy();
    expect(screen.getByText("Approved ahead")).toBeTruthy();
    expect(screen.getByText("MacBook Pro")).toBeTruthy();
    expect(screen.getByText("Engineering")).toBeTruthy();
    expect(screen.getByText("My sites")).toBeTruthy();
    expect(screen.getByText("github.com, docs.mistysys.com")).toBeTruthy();
    expect(screen.getByText("Website")).toBeTruthy();
    expect(screen.getByText("2 hours, $15 max")).toBeTruthy();
    expect(screen.getByText("Weekdays at 09:00")).toBeTruthy();
    expect(screen.getByText("Version 3, signed on MacBook Pro")).toBeTruthy();

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Cancel", "Edit", "Confirm"]);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("shows Re-sign when the signature needs re-signing and renders Ask/Bypass and Open web labels", () => {
    const onConfirm = vi.fn();
    render(
      <BotCard
        {...baseProps}
        permissionMode="bypass"
        siteScope="open_web"
        listedSites={[]}
        dailyLimit={{ workingTime: "1 hour" }}
        signature={{
          version: 4,
          signerDevice: "Studio Mac",
          status: "needs_resign",
        }}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("Bypass")).toBeTruthy();
    expect(screen.getByText("Open web")).toBeTruthy();
    expect(screen.getByText("1 hour")).toBeTruthy();
    expect(screen.getByText("Version 4, signed on Studio Mac, needs re-sign")).toBeTruthy();

    const primary = screen.getByRole("button", { name: "Re-sign" });
    fireEvent.click(primary);
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
