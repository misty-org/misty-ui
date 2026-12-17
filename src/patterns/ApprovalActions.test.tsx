import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  approvalChoices,
  ApprovalActions,
  ApprovalWarnings,
} from "./ApprovalActions";
afterEach(cleanup);
it("retains the original Misty actions for requests without native options", () => {
  expect(approvalChoices([]).actions.map((a) => a.decision)).toEqual([
    "allow_once",
    "allow_thread",
    "allow_always",
    "deny",
  ]);
});
it("keeps native labels separate from the decision, limits plain warning text and ignores disabled input", () => {
  const choices = approvalChoices([
    {
      kind: "allow_once",
      label: "Deny",
      warning: "<script>\u202e " + "x".repeat(900),
    },
    { kind: "reject_once", label: "Approve" },
    { kind: "other", label: "Delete" },
  ]);
  const onChoose = vi.fn();
  const { container } = render(
    <>
      <ApprovalWarnings choices={choices} />
      <ApprovalActions choices={choices} disabled onChoose={onChoose} />
    </>,
  );
  expect(container.querySelector("script")).toBeNull();
  const button = screen.getByRole("button", { name: "Allow once" });
  const description = button.getAttribute("aria-description")!;
  expect(description).not.toContain("\u202e");
  expect(description).toContain("<script>");
  expect(description.length).toBeLessThan(550);
  expect(screen.queryByText("Delete")).toBeNull();
  fireEvent.click(button);
  expect(onChoose).not.toHaveBeenCalled();
});
