// Adapted from T3 Code GitActionsControl.logic.test.ts and
// SourceControlRepositoryService.test.ts. MIT, Copyright (c) 2026 T3 Tools Inc.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PublishRepositoryDialog } from "../src/patterns/review/PublishRepositoryDialog";
import { WorkingTreeToolbar } from "../src/patterns/review/WorkingTreeToolbar";
import {
  validPublishName,
  validPublishRemote,
} from "../src/patterns/review/repository_publish";

afterEach(cleanup);
const button = (name: string) => screen.findByRole("button", { name });
const click = async (name: string) => fireEvent.click(await button(name));
const host = {
  provider: "github",
  host: "github.com",
  viewer: "octocat",
  branch: "main",
  head: null,
} as const;

it("offers a separate publish action only when the host supplies it, keeping push distinct", async () => {
  const props = {
    branch: "main",
    busy: false,
    scope: "all" as const,
    query: "",
    tree: false,
    onScope: vi.fn(),
    onTree: vi.fn(),
    onQuery: vi.fn(),
    onPull: vi.fn(),
    onPush: vi.fn(),
    onRefresh: vi.fn(),
  };
  const onPublish = vi.fn();
  const surface = render(<WorkingTreeToolbar {...props} />);
  expect(
    screen.queryByRole("button", { name: "Publish repository" }),
  ).toBeNull();
  surface.rerender(<WorkingTreeToolbar {...props} onPublish={onPublish} />);
  await click("Publish repository");
  expect(onPublish).toHaveBeenCalledTimes(1);
  expect(props.onPush).not.toHaveBeenCalled();
});

it("reviews private HTTPS by default and reports an empty repository without a push", async () => {
  const onPublish = vi.fn().mockResolvedValue("remote_added");
  render(
    <PublishRepositoryDialog
      folder="/workspace"
      onCheck={async () => host}
      onPublish={onPublish}
      onClose={vi.fn()}
      onOpen={vi.fn()}
    />,
  );
  await click("Check account");
  const input = await screen.findByLabelText("Repository name");
  fireEvent.change(input, { target: { value: "demo" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onPublish).not.toHaveBeenCalled();
  await click("Review publication");
  expect(
    screen.getByText(
      /origin to \/workspace using https:\/\/github.com\/octocat\/demo.git/,
    ),
  ).toBeTruthy();
  expect(onPublish).not.toHaveBeenCalled();
  await click("Publish private repository");
  expect(onPublish).toHaveBeenCalledExactlyOnceWith({
    expected: host,
    name: "demo",
    remoteName: "origin",
    protocol: "https",
    visibility: "private",
  });
  await screen.findByText(/Created an empty repository/);
});

it("drops a public choice when returning to provider selection", async () => {
  const check = vi.fn().mockResolvedValue(host);
  const onPublish = vi.fn();
  render(
    <PublishRepositoryDialog
      folder="/workspace"
      onCheck={check}
      onPublish={onPublish}
      onClose={vi.fn()}
      onOpen={vi.fn()}
    />,
  );
  await click("Check account");
  fireEvent.click(await screen.findByRole("radio", { name: "Public" }));
  fireEvent.click(await screen.findByRole("radio", { name: "SSH" }));
  await click("Back");
  await click("Check account");
  expect(
    (await screen.findByRole("radio", { name: "Private" })).getAttribute(
      "aria-checked",
    ),
  ).toBe("true");
  expect(
    (await screen.findByRole("radio", { name: "HTTPS" })).getAttribute(
      "aria-checked",
    ),
  ).toBe("true");
  expect(check).toHaveBeenCalledTimes(2);
  expect(onPublish).not.toHaveBeenCalled();
});

it("accepts exact slug and remote limits without interpreting owner paths, flags or URLs", () => {
  for (const name of ["x", "_name", "fix-1.2", "a".repeat(100)])
    expect(validPublishName(name)).toBe(true);
  for (const name of [
    "",
    ".demo",
    "-demo",
    "a..b",
    "slug.GIT",
    "slug.",
    "a".repeat(101),
    "org/repo",
    "https://example.com/example",
    "\n",
  ])
    expect(validPublishName(name)).toBe(false);
  for (const name of ["origin", "a_1", "b".repeat(63)])
    expect(validPublishRemote(name)).toBe(true);
  for (const name of [
    "",
    "_origin",
    "-push",
    "demo.git",
    "origin/master",
    "b".repeat(64),
  ])
    expect(validPublishRemote(name)).toBe(false);
});
