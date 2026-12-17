import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PRLineComment } from "./PRLineComment";

afterEach(cleanup);

it("requires an explicit side and line when a selection crosses versions", async () => {
  const onPost = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <PRLineComment
      label="owner/repo #1"
      target={{
        path: "index.ts",
        patch: "@@ -10,2 +10,2 @@\n-a\n-b\n+c\n+d\n",
        range: { start: 10, side: "deletions", end: 11, endSide: "additions" },
      }}
      onPost={onPost}
      onClose={onClose}
    />,
  );
  expect(screen.getByRole("alert").textContent).toContain(
    "crosses both versions",
  );
  fireEvent.change(screen.getByLabelText("Comment"), {
    target: { value: "Check the return." },
  });
  const post = screen.getByRole("button", { name: "Post to GitHub" });
  expect(post.hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("radio", { name: "Modified" }));
  fireEvent.change(screen.getByLabelText("Line"), { target: { value: "11" } });
  expect(onPost).not.toHaveBeenCalled();
  fireEvent.click(post);
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onPost).toHaveBeenCalledExactlyOnceWith({
    path: "index.ts",
    left: false,
    line: 11,
    startLine: undefined,
    body: "Check the return.",
  });
});

it("asks for one explicit GitLab anchor instead of truncating a selected range", async () => {
  const onPost = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <PRLineComment
      provider="GitLab"
      label="team/repo !3"
      target={{
        path: "old.md",
        patch: "@@ -1,2 +1 @@\n-a\n-b\n+c\n",
        range: { start: 1, end: 2, side: "deletions" },
      }}
      onPost={onPost}
      onClose={onClose}
    />,
  );
  expect(screen.getByRole("alert").textContent).toContain("single line");
  expect(screen.queryByLabelText("Through line (optional)")).toBeNull();
  fireEvent.change(screen.getByLabelText("Comment"), {
    target: { value: "Please restore this example" },
  });
  const post = screen.getByRole("button", { name: "Post to GitLab" });
  expect(post.hasAttribute("disabled")).toBe(true);
  fireEvent.change(screen.getByLabelText("Line"), { target: { value: "2" } });
  fireEvent.click(post);
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onPost).toHaveBeenCalledExactlyOnceWith({
    path: "old.md",
    left: true,
    line: 2,
    startLine: undefined,
    body: "Please restore this example",
  });
});
