import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Dog, Smile } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmojiPicker, type EmojiChoice, type EmojiSection } from "./EmojiPicker";

vi.mock("../display/Emoji", () => ({
  Emoji: (props: { emoji: string }) => <span>{props.emoji}</span>,
}));

const smileys: EmojiChoice[] = [
  { emoji: "😀", name: "grinning face" },
  { emoji: "😂", name: "face with tears of joy" },
];
const animals: EmojiChoice[] = [{ emoji: "🐶", name: "dog face" }];
const sections: EmojiSection[] = [
  { id: "smileys", title: "Smileys", icon: Smile, emojis: smileys },
  { id: "animals", title: "Animals", icon: Dog, emojis: animals },
  { id: "more", title: "More", icon: Dog, emojis: [{ emoji: "🐱", name: "cat face" }] },
];
const search = (query: string) =>
  [...smileys, ...animals].filter((choice) => choice.name.includes(query.trim().toLowerCase()));

let frames: FrameRequestCallback[] = [];

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function picker(more: Partial<Parameters<typeof EmojiPicker>[0]> = {}) {
  const onPick = vi.fn();
  render(
    <EmojiPicker sections={sections} search={search} onPick={onPick} {...more}>
      <button type="button">Add reaction</button>
    </EmojiPicker>,
  );
  return { onPick };
}

const open = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Add reaction" }));
  return screen.findByRole("dialog", { name: "Emoji" });
};

describe("EmojiPicker", () => {
  it("opens from its trigger with the emoji under their sections, and closes on a pick", async () => {
    const { onPick } = picker();
    await open();
    expect(screen.getByRole("region", { name: "Smileys" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "More" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "dog face" }));
    expect(onPick).toHaveBeenCalledWith("🐶", false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays open on a shift-click", async () => {
    const { onPick } = picker();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "grinning face" }), { shiftKey: true });
    expect(onPick).toHaveBeenCalledWith("😀", true);
    expect(screen.getByRole("dialog", { name: "Emoji" })).toBeTruthy();
  });

  it("names the emoji under the pointer or in focus along its foot", async () => {
    picker();
    const dialog = await open();
    const foot = dialog.querySelector('[aria-hidden="true"].border-t')!;
    expect(foot.textContent).toBe("");
    fireEvent.pointerEnter(screen.getByRole("button", { name: "dog face" }));
    expect(foot.textContent).toContain("dog face");
    fireEvent.focus(screen.getByRole("button", { name: "grinning face" }));
    expect(foot.textContent).toContain("grinning face");
  });

  it("narrows to what the search finds and picks the first on Enter", async () => {
    const { onPick } = picker();
    await open();
    const field = screen.getByRole("textbox", { name: "Search emoji" });
    fireEvent.change(field, { target: { value: "face" } });
    expect(screen.queryByRole("toolbar", { name: "Emoji sections" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Smileys" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /face/ })).toHaveLength(3);
    fireEvent.keyDown(field, { key: "a" });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    fireEvent.keyDown(field, { key: "Enter", repeat: true });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(onPick).toHaveBeenCalledWith("😀", true);
  });

  it("says when nothing matches, and Enter then picks nothing", async () => {
    const { onPick } = picker();
    await open();
    const field = screen.getByRole("textbox", { name: "Search emoji" });
    fireEvent.keyDown(field, { key: "Enter" });
    fireEvent.change(field, { target: { value: "zebra" } });
    expect(screen.getByText("No emoji match")).toBeTruthy();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onPick).not.toHaveBeenCalled();
  });

  it("jumps to a section, clearing the search", async () => {
    picker();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Animals" }));
    act(() => frames.forEach((frame) => frame(0)));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    const scrolled = vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1) as Element;
    expect(scrolled.getAttribute("aria-label")).toBe("Animals");
  });

  it("shows the spinner while the emoji load", async () => {
    render(<EmojiPicker sections={[]} search={search} onPick={vi.fn()} open anchor={<span>Anchor</span>} />);
    expect(await screen.findByRole("status", { name: "Emoji" })).toBeTruthy();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("opens from open over an anchor and tells its owner when it closes", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <EmojiPicker sections={sections} search={search} onPick={vi.fn()} open={false} onOpenChange={onOpenChange} />,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<EmojiPicker sections={sections} search={search} onPick={vi.fn()} open onOpenChange={onOpenChange} side="bottom" align="start" />);
    await screen.findByRole("dialog", { name: "Emoji" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Search emoji" }), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("picks the skin tone from its menu", async () => {
    const onChange = vi.fn();
    picker({
      skinTones: {
        options: [
          { label: "Default", sample: "✋" },
          { label: "Dark", sample: "✋🏿" },
        ],
        value: 0,
        onChange,
      },
    });
    await open();
    fireEvent.keyDown(screen.getByRole("button", { name: "Skin tone" }), { key: "Enter" });
    const dark = await screen.findByRole("menuitemradio", { name: /Dark/ });
    expect(screen.getByRole("menuitemradio", { name: /Default/ }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(dark);
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("shows no sample for a tone it doesn't have", async () => {
    picker({ skinTones: { options: [], value: 3, onChange: vi.fn() } });
    await open();
    expect(screen.getByRole("button", { name: "Skin tone" }).textContent).toBe("");
  });

  it("draws a far section's emoji only once it nears the view", async () => {
    const watchers: { callback: IntersectionObserverCallback; disconnect: ReturnType<typeof vi.fn> }[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        disconnect = vi.fn();
        constructor(callback: IntersectionObserverCallback) {
          watchers.push({ callback, disconnect: this.disconnect });
        }
        observe() {}
      },
    );
    picker();
    await open();
    expect(screen.getByRole("button", { name: "dog face" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "cat face" })).toBeNull();
    expect(watchers).toHaveLength(1);
    act(() => watchers[0]!.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(screen.queryByRole("button", { name: "cat face" })).toBeNull();
    act(() => watchers[0]!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(screen.getByRole("button", { name: "cat face" })).toBeTruthy();
    expect(watchers[0]!.disconnect).toHaveBeenCalled();
  });
});
