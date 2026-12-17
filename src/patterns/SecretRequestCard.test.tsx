import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SecretRequestCard } from "./SecretRequestCard";

afterEach(cleanup);
const button = (name: string) =>
  screen.getByRole("button", { name }) as HTMLButtonElement;
function open(onCheck = vi.fn().mockResolvedValue("ready")) {
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  const onDecline = vi.fn().mockResolvedValue(undefined);
  render(
    <SecretRequestCard
      agent="Ada"
      label="API_KEY"
      onCheck={onCheck}
      onConfirm={onConfirm}
      onDecline={onDecline}
    />,
  );
  fireEvent.click(button("Review privately"));
  const entry = screen.getByLabelText(
    "1Password reference",
  ) as HTMLInputElement;
  return { onCheck, onConfirm, onDecline, entry };
}
it("checks only a reference, invalidates confirmation on edit and drops it on Back", async () => {
  const { entry, onCheck, onConfirm } = open();
  const confirm = button("Share availability only");
  expect(confirm.disabled).toBe(true);
  fireEvent.change(entry, { target: { value: "plain value" } });
  expect(entry.value).toBe("");
  expect(button("Check reference").disabled).toBe(true);
  fireEvent.change(entry, { target: { value: "op://Local/Sample/value" } });
  expect(onCheck).not.toHaveBeenCalled();
  fireEvent.click(button("Check reference"));
  await waitFor(() => expect(confirm.disabled).toBe(false));
  expect(onCheck).toHaveBeenCalledExactlyOnceWith("op://Local/Sample/value");
  fireEvent.change(entry, { target: { value: "op://Local/Other/value" } });
  expect(confirm.disabled).toBe(true);
  fireEvent.click(button("Back"));
  fireEvent.click(button("Review privately"));
  expect(
    (screen.getByLabelText("1Password reference") as HTMLInputElement).value,
  ).toBe("");
  expect(button("Share availability only").disabled).toBe(true);
  expect(onConfirm).not.toHaveBeenCalled();
});
it("blocks duplicate checks, disables confirmation on failure and masks errors", async () => {
  let fail = (_: Error) => {};
  const onCheck = vi.fn().mockImplementation(
    () =>
      new Promise((_, reject) => {
        fail = reject;
      }),
  );
  const { entry, onConfirm } = open(onCheck);
  fireEvent.change(entry, { target: { value: "op://Local/Sample/value" } });
  const check = button("Check reference");
  fireEvent.click(check);
  fireEvent.click(check);
  expect(check.disabled).toBe(true);
  expect(onCheck).toHaveBeenCalledTimes(1);
  fail(Error("raw auth error"));
  await screen.findByText(/Couldn’t confirm this request/);
  expect(document.body.textContent).not.toContain("raw auth error");
  const confirm = button("Share availability only");
  expect(confirm.disabled).toBe(true);
  fireEvent.click(confirm);
  expect(onConfirm).not.toHaveBeenCalled();
});

it("binds the check to the selected account and clears it on Back", async () => {
  const { entry, onCheck } = open();
  const account = screen.getByLabelText("1Password account");
  fireEvent.change(entry, { target: { value: "op://Work/Sample/key" } });
  for (const value of ["-h", "work team", "_wrong", "a".repeat(254)]) {
    fireEvent.change(account, { target: { value } });
    expect(button("Check reference").disabled).toBe(true);
  }
  fireEvent.change(account, { target: { value: "company.1password.com" } });
  fireEvent.click(button("Check reference"));
  await waitFor(() =>
    expect(button("Share availability only").disabled).toBe(false),
  );
  expect(onCheck).toHaveBeenCalledExactlyOnceWith(
    "op://Work/Sample/key",
    "company.1password.com",
  );
  fireEvent.change(account, { target: { value: "" } });
  expect(button("Share availability only").disabled).toBe(true);
  fireEvent.change(account, { target: { value: "office" } });
  fireEvent.click(button("Back"));
  fireEvent.click(button("Review privately"));
  expect(
    (screen.getByLabelText("1Password account") as HTMLInputElement).value,
  ).toBe("");
});
