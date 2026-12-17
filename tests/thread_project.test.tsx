// T3 Code threadActionMenu.logic.test.ts + runtimeLayer.test.ts at 3230a8a3.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ThreadProjectDialog } from "../src/patterns/ThreadProjectDialog";
afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
function review() {
  const create = vi.fn();
  const onClose = vi.fn();
  const onCreated = vi.fn();
  const read = vi.fn(async (_signal: AbortSignal) => ({
    promotion: {
      name: "Release",
      validName: (value: string) => value.trim().length > 0,
      create,
    },
  }));
  render(<ThreadProjectDialog {...{ read, onCreated, onClose }} />);
  return { read, create, onClose, onCreated };
}
it("requires a confirmed name and permits one outstanding promotion", async () => {
  const { create, onCreated } = review();
  const field = await screen.findByLabelText("Project name");
  fireEvent.keyDown(field, { key: "Enter" });
  expect(create).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: "" } });
  const submit = button("Create project");
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.change(field, { target: { value: "Release review" } });
  let done!: () => void;
  create.mockReturnValue(
    new Promise<void>((resolve) => {
      done = resolve;
    }),
  );
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(create).toHaveBeenCalledExactlyOnceWith("Release review");
  expect(button("Cancel")).toHaveProperty("disabled", true);
  done();
  await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
});
it("cancels an open review without changing the project", async () => {
  const { read, create, onClose } = review();
  await screen.findByLabelText("Project name");
  fireEvent.click(button("Cancel"));
  expect(onClose).toHaveBeenCalledOnce();
  expect(read.mock.calls[0][0].aborted).toBe(true);
  expect(create).not.toHaveBeenCalled();
});
it("does not repeat an uncertain write or echo sensitive errors", async () => {
  const { create, onCreated } = review();
  await screen.findByLabelText("Project name");
  create.mockRejectedValue(Error("/private/detail"));
  fireEvent.click(button("Create project"));
  const error = await screen.findByRole("alert");
  expect(error.textContent).toContain("Check Projects");
  expect(error.textContent).not.toContain("/private");
  expect(button("Create project")).toHaveProperty("disabled", true);
  expect(onCreated).not.toHaveBeenCalled();
});
it("rejects a non-managed thread without offering an editable name", async () => {
  render(
    <ThreadProjectDialog
      read={async () => ({})}
      onCreated={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  await screen.findByRole("alert");
  expect(screen.queryByLabelText("Project name")).toBeNull();
  expect(button("Create project")).toHaveProperty("disabled", true);
});
