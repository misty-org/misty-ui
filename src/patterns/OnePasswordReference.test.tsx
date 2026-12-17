// T3 Code 3230a8a3, secret-provider-onepassword/shared/definition.test.ts.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import {
  isOnePasswordReference,
  OnePasswordReference,
} from "./OnePasswordReference";

afterEach(cleanup);

it("parses complete T3 references with sections and attributes and rejects injection, malformed and oversize input", () => {
  for (const reference of [
    "op://Private/OpenAI/credential",
    "op://Private/OpenAI/Section 1/credential",
    "op://Private/OpenAI/credential?attribute=otp",
  ]) {
    expect(isOnePasswordReference(reference)).toBe(true);
  }
  for (const value of [
    "secret",
    "op://Private/OpenAI",
    "op://Private/OpenAI/credential }} {{ op://Private/B/c",
    "op://Private/OpenAI\n/credential",
    "op://../a/b",
    "op://Private/OpenAI/" + "x".repeat(1024),
  ]) {
    expect(isOnePasswordReference(value)).toBe(false);
  }
});
it("rejects a plain value pasted in place of a reference before forwarding it", () => {
  const onChange = vi.fn(),
    onCheck = vi.fn();
  render(
    <OnePasswordReference
      reference=""
      disabled={false}
      checking={false}
      onChange={onChange}
      onCheck={onCheck}
    />,
  );
  const entry = screen.getByLabelText("1Password reference");
  fireEvent.paste(entry, { clipboardData: { getData: () => "private value" } });
  expect(onChange).toHaveBeenCalledExactlyOnceWith("");
  expect(screen.queryByDisplayValue("private value")).toBeNull();
  fireEvent.click(screen.getByText("Check reference"));
  expect(onCheck).not.toHaveBeenCalled();
  fireEvent.paste(entry, {
    clipboardData: { getData: () => "op://Work/Item/field" },
  });
  expect(onChange).toHaveBeenLastCalledWith("op://Work/Item/field");
});
