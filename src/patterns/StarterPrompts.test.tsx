import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Code, Globe, Pencil } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StarterPrompts, type StarterPrompt } from "./StarterPrompts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const prompts: StarterPrompt[] = [
  { label: "Write a plan", icon: Pencil, prompt: "Write a plan for" },
  { label: "Research", icon: Globe, prompt: "Research" },
  { label: "Fix a bug", icon: Code, prompt: "Fix the bug in" },
];

describe("StarterPrompts", () => {
  it("hands the picked prompt to the caller", () => {
    const onPick = vi.fn();
    render(<StarterPrompts label="Ideas" prompts={prompts} onPick={onPick} align="start" />);
    const list = screen.getByRole("list", { name: "Ideas" });
    expect(within(list).getAllByRole("button")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Research" }));
    expect(onPick).toHaveBeenCalledWith(prompts[1]);
  });

  it("as chips, hides the chips that wrap past the first line", () => {
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      const items = [...(this.parentElement?.children ?? [])];
      return items.indexOf(this) >= 2 ? 40 : 0;
    });
    const onPick = vi.fn();
    render(<StarterPrompts label="Ideas" prompts={prompts} onPick={onPick} variant="chips" />);
    const items = within(screen.getByRole("list", { name: "Ideas", hidden: true })).getAllByRole("listitem", { hidden: true });
    expect(items.map((item) => item.hidden)).toEqual([false, false, true]);
    fireEvent.click(screen.getByRole("button", { name: "Write a plan" }));
    expect(onPick).toHaveBeenCalledWith(prompts[0]);
  });
});
