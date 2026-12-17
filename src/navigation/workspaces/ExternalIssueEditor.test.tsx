import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  ExternalIssueEditor,
  type ExternalIssueSnapshot,
} from "./ExternalIssueEditor";

afterEach(cleanup);
const snapshot: ExternalIssueSnapshot = {
  title: "Original",
  description: null,
  priority: null,
  types: [],
  project: "QA · Quality",
  revision: "revision",
  ticket: "ticket",
  viewer: "Alex",
};
const initial = { kind: "edit", id: "42", key: "QA-6" } as const;
const button = (name: string) => screen.getByRole("button", { name });
async function open(source: ExternalIssueSnapshot = snapshot) {
  const save = vi.fn().mockResolvedValue(initial.key);
  const success = vi.fn();
  render(
    <ExternalIssueEditor
      provider={source.priority === null ? "jira" : "linear"}
      initial={initial}
      actions={{ prepare: async () => source, save }}
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  await screen.findByLabelText("Title");
  return { save, success };
}
it("preserves a rich Jira document through a title-only edit and keeps the review step explicit", async () => {
  const { save, success } = await open();
  expect(screen.queryByLabelText("Description")).toBeNull();
  expect(screen.getByText(/leaves it intact/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: "Clearer title" },
  });
  fireEvent.click(button("Review changes"));
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(button("Save changes in Jira"));
  await waitFor(() => expect(success).toHaveBeenCalledExactlyOnceWith("QA-6"));
  expect(save).toHaveBeenCalledExactlyOnceWith({
    target: initial,
    title: "Clearer title",
    description: null,
    priority: null,
    issueType: null,
    ticket: "ticket",
    revision: "revision",
  });
});
it("measures UTF-8 before offering a review or spending a one-use ticket", async () => {
  const { save } = await open({
    ...snapshot,
    description: "Ready",
    priority: 2,
  });
  const text = screen.getByLabelText("Description");
  fireEvent.change(text, { target: { value: "文".repeat(11000) } });
  expect(screen.getByText(/32 KB/)).toBeTruthy();
  expect(button("Review changes").hasAttribute("disabled")).toBe(true);
  fireEvent.change(text, { target: { value: "文".repeat(10000) } });
  expect(button("Review changes").hasAttribute("disabled")).toBe(false);
  expect(save).not.toHaveBeenCalled();
});
