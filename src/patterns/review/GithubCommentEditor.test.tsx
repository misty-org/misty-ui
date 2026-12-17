import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GithubCommentEditor } from "./GithubCommentEditor";

afterEach(cleanup);

const comment = {
  commentId: "original",
  revision: "read",
  viewer: "casey",
  body: "Initial",
};
const button = (name: string) => screen.getByRole("button", { name });
it("keeps an unconfirmed edit available to copy and blocks repeated writes", async () => {
  const onEdit = vi.fn().mockRejectedValue(new Error("lost receipt"));
  render(<GithubCommentEditor {...comment} onEdit={onEdit} />);
  fireEvent.click(button("Edit comment"));
  const body = await screen.findByRole("textbox");
  fireEvent.change(body, { target: { value: "Updated" } });
  const submit = button("Save on GitHub");
  fireEvent.click(submit);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Copy your draft",
  );
  expect((body as HTMLTextAreaElement).value).toBe("Updated");
  expect(submit.hasAttribute("disabled")).toBe(true);
  fireEvent.click(submit);
  expect(onEdit).toHaveBeenCalledTimes(1);
  expect(onEdit).toHaveBeenCalledWith({
    kind: "edit",
    commentId: "original",
    revision: "read",
    body: "Updated",
  });
});
it("requires explicit delete confirmation and blocks an uncertain retry", async () => {
  const onDelete = vi.fn().mockResolvedValue(false);
  render(<GithubCommentEditor {...comment} onDelete={onDelete} />);
  fireEvent.click(button("Delete comment"));
  expect(await screen.findByText("Initial")).toBeTruthy();
  expect(onDelete).not.toHaveBeenCalled();
  const submit = button("Delete on GitHub");
  fireEvent.click(submit);
  expect((await screen.findByRole("alert")).textContent).toContain("Refresh");
  expect(submit.hasAttribute("disabled")).toBe(true);
  expect(onDelete).toHaveBeenCalledWith({
    kind: "delete",
    commentId: "original",
    revision: "read",
  });
});
