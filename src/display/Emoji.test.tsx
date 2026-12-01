import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Emoji, EmojiText, emojiImage, splitEmoji } from "./Emoji";

vi.mock("./twemoji_urls", () => ({
  twemojiUrls: { "1f600": "/twemoji/1f600.svg", "1f680": "/twemoji/1f680.svg" },
}));

afterEach(cleanup);

describe("splitEmoji", () => {
  it("cuts text into its words and its emoji, in order", () => {
    expect(splitEmoji("hi 👋 there 🎉")).toEqual([
      { text: "hi " },
      { emoji: "👋" },
      { text: " there " },
      { emoji: "🎉" },
    ]);
    expect(splitEmoji("🎉!")).toEqual([{ emoji: "🎉" }, { text: "!" }]);
  });

  it("keeps text with no emoji as one piece", () => {
    expect(splitEmoji("plain words")).toEqual([{ text: "plain words" }]);
  });
});

describe("Emoji", () => {
  it("shows the system's emoji until the set loads, then its drawing", async () => {
    expect(emojiImage("😀")).toBeNull();
    const { container } = render(<Emoji emoji="😀" className="big" />);
    expect(container.querySelector("span")?.textContent).toBe("😀");
    const image = await screen.findByRole("img", { name: "😀" });
    expect(image.getAttribute("src")).toMatch(/1f600\.svg/);
    expect(emojiImage("😀")).toBe(image.getAttribute("src"));
  });

  it("keeps the system's emoji for one the set doesn't have", async () => {
    render(
      <>
        <Emoji emoji="😀" />
        <Emoji emoji="x" />
      </>,
    );
    await screen.findByRole("img", { name: "😀" });
    expect(screen.getByText("x").tagName).toBe("SPAN");
    expect(emojiImage("plain")).toBeNull();
  });
});

describe("EmojiText", () => {
  it("draws each emoji among the words", async () => {
    const { container } = render(
      <p>
        <EmojiText>{"Ship it 🚀 now"}</EmojiText>
      </p>,
    );
    await screen.findByRole("img", { name: "🚀" });
    expect(container.textContent).toBe("Ship it  now");
    expect(container.querySelector("p")!.firstChild!.textContent).toBe("Ship it ");
  });

  it("leaves text with no emoji as it is", () => {
    const { container } = render(
      <p>
        <EmojiText>{"No emoji here"}</EmojiText>
      </p>,
    );
    expect(container.querySelector("p")!.innerHTML).toBe("No emoji here");
  });
});

describe("loading the set", () => {
  it("tries again after the set fails to load", async () => {
    vi.resetModules();
    let fail = true;
    vi.doMock("./twemoji_urls", () => {
      if (fail) throw new Error("offline");
      return { twemojiUrls: { "1f600": "/smile.svg" } };
    });
    const fresh = await import("./Emoji");
    const first = render(<fresh.Emoji emoji="😀" />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(first.container.querySelector("img")).toBeNull();
    first.unmount();
    fail = false;
    vi.resetModules();
    const again = await import("./Emoji");
    render(<again.Emoji emoji="😀" />);
    await waitFor(() => expect(screen.getByRole("img", { name: "😀" }).getAttribute("src")).toBe("/smile.svg"));
    vi.doUnmock("./twemoji_urls");
  });
});
