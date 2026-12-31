import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  BrowserAddressField,
  type BrowserAddressHandle,
} from "../desktop/src/patterns/BrowserAddressField";

afterEach(cleanup);

function address(disabled = false) {
  const ref = createRef<BrowserAddressHandle>();
  const submit = vi.fn();
  const show = vi.fn();
  const remove = vi.fn();
  const clear = vi.fn();
  const api = "https://site.test/api";
  const docs = "https://site.test/docs";
  render(
    <BrowserAddressField
      ref={ref}
      disabled={disabled}
      display="site.test"
      url="https://site.test/app"
      entries={[
        { url: api, title: "API", tab: "other" },
        { url: api, title: "API" },
        { url: docs, title: "Docs" },
      ]}
      onSubmit={submit}
      onSwitch={show}
      onRemove={remove}
      onClear={clear}
    />,
  );
  const input = screen.getByRole("combobox") as HTMLInputElement;
  const focus = (history = false) => act(() => ref.current?.focus(history));
  const press = (key: string, init?: KeyboardEventInit) =>
    fireEvent.keyDown(input, { key, ...init });
  const type = (value: string) =>
    fireEvent.change(input, { target: { value } });
  return { input, focus, press, type, submit, show, remove, clear, api, docs };
}

it("previews matches, restores a typed address on Escape, and can switch to an existing page", () => {
  const { input, focus, press, type, submit, show, remove, api, docs } =
    address();
  focus();
  expect(input.value).toBe("https://site.test/app");
  type("site");
  expect(screen.getAllByRole("option")).toHaveLength(2);
  press("ArrowDown");
  expect(input.value).toBe(api);
  press("Delete", { shiftKey: true });
  expect(remove).not.toHaveBeenCalled();
  press("ArrowDown");
  expect(input.value).toBe(docs);
  press("Escape");
  expect(input.value).toBe("site");
  press("ArrowDown");
  press("Tab");
  expect(document.activeElement).toBe(input);
  expect(
    screen
      .getByRole("button", { name: "Switch to tab" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  press("Enter");
  expect(show).toHaveBeenCalledWith("other");
  expect(submit).not.toHaveBeenCalled();
});

it("searches recent pages, removes a row and opens the chosen address in a new tab", () => {
  const { focus, type, press, submit, clear, remove, docs } = address();
  focus(true);
  type("docs");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  press("ArrowDown");
  press("Delete", { shiftKey: true });
  expect(remove).toHaveBeenCalledWith(docs);
  fireEvent.click(screen.getByRole("button", { name: "Clear list" }));
  expect(clear).toHaveBeenCalledOnce();
  press("ArrowDown");
  press("Enter", { altKey: true });
  expect(submit).toHaveBeenCalledWith(docs, true);
});

it("keeps locked views read only and ignores IME confirmation", () => {
  const locked = address(true);
  locked.focus(true);
  expect(document.activeElement).not.toBe(locked.input);
  expect(screen.queryByRole("option")).toBeNull();
  cleanup();
  const { focus, press, submit } = address();
  focus();
  press("Enter", { isComposing: true });
  expect(submit).not.toHaveBeenCalled();
});

it("keeps unmatched searches local to history and preserves unmatched URL edits", () => {
  const { input, focus, press, type, submit } = address();
  focus(true);
  type("never visited this");
  press("ArrowDown");
  press("Enter");
  expect(submit).not.toHaveBeenCalled();
  press("Escape");
  expect(input.value).toBe("https://site.test/app");
  type("localhost:1234/new");
  press("ArrowUp");
  expect(input.value).toBe("localhost:1234/new");
});

it("Shift+Tab restores normal navigation after focusing a switch action", () => {
  const { focus, press, type, submit, show, api } = address();
  focus();
  type("site");
  press("ArrowDown");
  press("Tab");
  press("Tab", { shiftKey: true });
  press("Enter");
  expect(show).not.toHaveBeenCalled();
  expect(submit).toHaveBeenCalledWith(api, false);
});
