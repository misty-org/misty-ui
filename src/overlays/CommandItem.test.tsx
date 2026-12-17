import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Bot, Paperclip } from "lucide-react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { Command, CommandGroup, CommandItem, CommandList } from "./Command";
import { SuggestionItem, SuggestionList } from "./SuggestionList";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(cleanup);

it("draws a description line under a command's label", () => {
  render(
    <Command>
      <CommandList>
        <CommandGroup>
          <CommandItem icon={Paperclip} label="Upload files" description="Choose files to add" />
        </CommandGroup>
      </CommandList>
    </Command>,
  );
  const option = screen.getByRole("option");
  expect(option.textContent).toContain("Upload files");
  expect(option.querySelector("[data-slot=command-item-description]")?.textContent).toBe(
    "Choose files to add",
  );
});

it("keeps a row's end control from picking the row", () => {
  const pick = vi.fn();
  const settings = vi.fn();
  render(
    <Command>
      <CommandList>
        <CommandGroup>
          <CommandItem
            icon={Bot}
            label="Writer"
            checked
            onSelect={pick}
            end={
              <button type="button" onClick={settings}>
                Settings
              </button>
            }
          />
        </CommandGroup>
      </CommandList>
    </Command>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Settings" }));
  expect(settings).toHaveBeenCalledOnce();
  expect(pick).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("option"));
  expect(pick).toHaveBeenCalledOnce();
});

it("fades a suggestion's detail after its label", () => {
  render(
    <SuggestionList>
      <SuggestionItem selected icon={Bot} label="Writer" detail="Drafts and edits long text" />
    </SuggestionList>,
  );
  const detail = document.querySelector("[data-slot=suggestion-detail]")!;
  expect(detail.textContent).toBe("Drafts and edits long text");
  expect(detail.className).toContain("max-w-1/2");
});

it("reveals a keyboard selection inside a long menu without chasing the pointer", () => {
  const list = (follow: boolean) => (
    <SuggestionList followSelection={follow}>
      <SuggestionItem selected icon={Bot} label="Reviewer" detail="Codex" />
    </SuggestionList>
  );
  const { rerender } = render(list(false));
  const parent = screen.getByRole("listbox");
  const row = screen.getByRole("option");
  Object.defineProperties(parent, { clientHeight: { value: 90 }, scrollHeight: { value: 300 } });
  vi.spyOn(parent, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 10, 220, 90));
  const bounds = vi.spyOn(row, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 90, 220, 30));
  rerender(list(false));
  expect(parent.scrollTop).toBe(0);
  rerender(list(true));
  expect(parent.scrollTop).toBe(20);
  bounds.mockReturnValue(new DOMRect(0, 0, 220, 30));
  rerender(list(true));
  expect(parent.scrollTop).toBe(10);
});
