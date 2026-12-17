import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { WorkflowResultPreview } from "./WorkflowOutput";

afterEach(cleanup);
it("previews the exact field and branch order before launch", () => {
  const { rerender } = render(
    <WorkflowResultPreview
      fields={[
        { branch: 2, name: "summary" },
        { branch: 1, name: "notes" },
      ]}
    />,
  );
  expect(JSON.parse(screen.getByText(/"summary"/).textContent!)).toEqual({
    summary: "[Branch 2]",
    notes: "[Branch 1]",
  });
  rerender(<WorkflowResultPreview fields={[{ branch: 2 }, { branch: 1 }]} />);
  expect(JSON.parse(screen.getByText(/Branch 2/).textContent!)).toEqual([
    "[Branch 2]",
    "[Branch 1]",
  ]);
  rerender(<WorkflowResultPreview join={["<", " > ", "!"]} />);
  expect(screen.getByText("<[Branch 1] > [Branch 2]!")).toBeTruthy();
  rerender(<WorkflowResultPreview />);
  expect(screen.getByText(/in branch order/)).toBeTruthy();
});
