import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChannelMessage,
  ChannelMessageText,
  ChannelReactions,
  ChannelReply,
  ReactionChip,
  TooltipProvider,
  isOutgoingConversationMessage,
} from "../desktop/src";

afterEach(cleanup);

describe("isOutgoingConversationMessage", () => {
  it("returns true only for the viewing human and false for other humans, agents, and bots", () => {
    const viewerUserId = "usr_alex";

    expect(
      isOutgoingConversationMessage(
        { role: "human", userId: "usr_alex" },
        viewerUserId,
      ),
    ).toBe(true);

    expect(
      isOutgoingConversationMessage(
        { role: "human", userId: "usr_sam" },
        viewerUserId,
      ),
    ).toBe(false);

    expect(
      isOutgoingConversationMessage(
        { role: "human", userId: "usr_alex" },
        null,
      ),
    ).toBe(false);

    expect(
      isOutgoingConversationMessage(
        { role: "human", userId: "usr_alex" },
        undefined,
      ),
    ).toBe(false);

    // Viewer's own agent is ALWAYS incoming (left-aligned)
    expect(
      isOutgoingConversationMessage(
        { role: "agent", userId: "usr_alex" },
        viewerUserId,
      ),
    ).toBe(false);

    // Viewer's own Bot is ALWAYS incoming (left-aligned)
    expect(
      isOutgoingConversationMessage(
        { role: "bot", userId: "usr_alex" },
        viewerUserId,
      ),
    ).toBe(false);
  });
});

it("reserves no space for a message until its body is ready", () => {
  const message = (ready: boolean) => (
    <TooltipProvider>
      <ChannelMessage
        name="main"
        time="12:18"
        dateTime="2026-12-15T12:18:00Z"
        ready={ready}
      >
        {ready && "Hello"}
      </ChannelMessage>
    </TooltipProvider>
  );
  const { container, rerender } = render(message(false));
  expect(container.childElementCount).toBe(0);
  rerender(message(true));
  expect(
    screen.getByRole("article", { name: "Message from main" }).textContent,
  ).toContain("Hello");
});

it("renders messages with symmetric rounding, horizontal gaps, and padding", () => {
  render(
    <TooltipProvider>
      <ChannelMessage
        name="Ada"
        time="10:44 PM"
        dateTime="2026-12-16T22:44:00Z"
      >
        yoooo
      </ChannelMessage>
      <ChannelMessage
        grouped
        name="Ada"
        time="10:45 PM"
        dateTime="2026-12-16T22:45:00Z"
      >
        follow-up
      </ChannelMessage>
    </TooltipProvider>,
  );
  const [first, grouped] = screen.getAllByRole("article", {
    name: "Message from Ada",
  });
  expect(first.className).toContain("rounded-lg");
  expect(first.className).not.toContain("rounded-r-lg");
  expect(first.className).toContain("mx-2");
  expect(first.className).toContain("px-3");
  expect(first.className).toContain("py-2");
  expect(grouped.className).toContain("rounded-lg");
  expect(grouped.className).toContain("mx-2");
  expect(grouped.className).toContain("py-1");
  expect(grouped.className).toContain("mt-0.5");
});

it("keeps both senders in the same left column", () => {
  render(
    <TooltipProvider>
      {[true, false].map((outgoing) => (
        <ChannelMessage
          key={String(outgoing)}
          outgoing={outgoing}
          name={outgoing ? "Alex" : "Sam"}
          avatar={<span data-testid={`avatar-${outgoing}`}>A</span>}
          time="10:44 PM"
          dateTime="2026-12-16T22:44:00Z"
          tools={<button type="button">Copy</button>}
          after={
            <ChannelReactions>
              <ReactionChip emoji="👍" count={1} mine onToggle={() => {}} />
            </ChannelReactions>
          }
        >
          <span>{outgoing ? "Mine" : "Theirs"}</span>
        </ChannelMessage>
      ))}
    </TooltipProvider>,
  );

  const outgoingArticle = screen.getByRole("article", {
    name: "Message from Alex",
  });
  const incomingArticle = screen.getByRole("article", {
    name: "Message from Sam",
  });

  // Body alignment
  const outgoingBody = screen.getByText("Mine").parentElement;
  const incomingBody = screen.getByText("Theirs").parentElement;
  expect(outgoingBody?.classList.contains("justify-self-end")).toBe(false);
  expect(incomingBody?.classList.contains("justify-self-end")).toBe(false);

  // Header alignment
  const outgoingHeader = within(outgoingArticle)
    .getByText("Alex")
    .closest("div.flex");
  const incomingHeader = within(incomingArticle)
    .getByText("Sam")
    .closest("div.flex");
  expect(outgoingHeader?.classList.contains("justify-end")).toBe(false);
  expect(incomingHeader?.classList.contains("justify-end")).toBe(false);

  // Avatar column placement
  const outgoingAvatarCol = screen
    .getByTestId("avatar-true")
    .closest("div");
  const incomingAvatarCol = screen
    .getByTestId("avatar-false")
    .closest("div");
  expect(outgoingAvatarCol?.classList.contains("order-last")).toBe(false);
  expect(incomingAvatarCol?.classList.contains("order-last")).toBe(false);

  // Tools bar placement
  const outgoingTools = within(outgoingArticle).getByRole("toolbar", {
    name: "Message actions",
  });
  const incomingTools = within(incomingArticle).getByRole("toolbar", {
    name: "Message actions",
  });
  expect(outgoingTools.classList.contains("right-3")).toBe(true);
  expect(incomingTools.classList.contains("right-3")).toBe(true);

  // After container alignment (reactions, attachments, thread replies)
  const outgoingAfter = within(outgoingArticle).getByRole("group", {
    name: "Reactions",
  }).parentElement;
  const incomingAfter = within(incomingArticle).getByRole("group", {
    name: "Reactions",
  }).parentElement;
  expect(outgoingAfter?.classList.contains("justify-items-start")).toBe(true);
  expect(incomingAfter?.classList.contains("justify-items-start")).toBe(true);
});

it("keeps reply previews on the left for both senders", () => {
  const onOpen = vi.fn();
  render(
    <TooltipProvider>
      <ChannelReply
        outgoing
        name="Sam"
        text="Original message"
        onOpen={onOpen}
      />
      <ChannelReply
        outgoing={false}
        name="Alex"
        text="Incoming reply"
        onOpen={onOpen}
      />
    </TooltipProvider>,
  );

  const outgoingButton = screen.getByRole("button", {
    name: /@Sam.*Original message/i,
  });
  const incomingButton = screen.getByRole("button", {
    name: /@Alex.*Incoming reply/i,
  });

  expect(outgoingButton.classList.contains("text-left")).toBe(true);
  expect(outgoingButton.parentElement?.classList.contains("flex-row-reverse")).toBe(
    false,
  );
  expect(outgoingButton.parentElement?.classList.contains("pl-5")).toBe(true);

  expect(incomingButton.classList.contains("text-left")).toBe(true);
  expect(
    incomingButton.parentElement?.classList.contains("flex-row-reverse"),
  ).toBe(false);
  expect(incomingButton.parentElement?.classList.contains("pl-5")).toBe(true);
});

it("supports grouped outgoing rows, editing/pending states, and long code blocks", () => {
  const longLine = "const payload = " + `"${"a".repeat(240)}";`;
  render(
    <TooltipProvider>
      <ChannelMessage
        outgoing
        grouped
        editing
        pending
        name="Alex"
        time="10:45 PM"
        shortTime="10:45"
        dateTime="2026-12-16T22:45:00Z"
      >
        <ChannelMessageText>
          <pre>
            <code>{longLine}</code>
          </pre>
        </ChannelMessageText>
      </ChannelMessage>
    </TooltipProvider>,
  );

  const article = screen.getByRole("article", { name: "Message from Alex" });
  expect(article.className).toContain("bg-row-hover");
  expect(article.className).toContain("mt-0.5");
  expect(article.className).toContain("grid-cols-[--spacing(10)_minmax(0,1fr)]");

  const code = screen.getByText(longLine);
  const bodyWrapper = code.closest("div.opacity-60");
  expect(bodyWrapper).not.toBeNull();
  expect(bodyWrapper?.classList.contains("opacity-60")).toBe(true);
  expect(bodyWrapper?.classList.contains("min-w-0")).toBe(true);
  expect(screen.getByText("10:45").closest("div")?.classList.contains("order-last")).toBe(
    false,
  );
});
