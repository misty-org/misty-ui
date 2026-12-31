import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import {
  CommentReactions,
  type CommentReactionSummary,
} from "./CommentReactions";
import { TooltipProvider } from "../../overlays/Tooltip";
afterEach(cleanup);
const summary: CommentReactionSummary = {
  viewer: "casey",
  revision: "seen",
  items: [
    { content: "heart", count: 2, viewerHasReacted: true },
    { content: "+1", count: 7, viewerHasReacted: false },
  ],
};
const button = (name: string) => screen.getByRole("button", { name });
it("keeps the eight reaction choices in order and requests confirmation before a GitHub reaction", async () => {
  const onAction = vi.fn().mockResolvedValue(true);
  render(
    <TooltipProvider>
      <CommentReactions
        author="sam"
        commentId="55"
        summary={summary}
        onAction={onAction}
      />
    </TooltipProvider>,
  );
  fireEvent.click(button("React to sam’s GitHub comment"));
  const picker = await screen.findByRole("group", { name: "GitHub reactions" });
  const options = within(picker).getAllByRole("button");
  expect(options.map((o) => o.textContent)).toEqual([
    "👍",
    "👎",
    "😄",
    "😕",
    "❤️",
    "🎉",
    "🚀",
    "👀",
  ]);
  expect(options[4]?.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button("Remove heart reaction"));
  expect(onAction).not.toHaveBeenCalled();
  await screen.findByText(/as @casey/);
  fireEvent.click(button("Remove on GitHub"));
  await waitFor(() =>
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      kind: "reaction",
      commentId: "55",
      revision: "seen",
      content: "heart",
      reacted: false,
    }),
  );
});
it("shows only existing counts when no authorized reaction handler is available", () => {
  render(<CommentReactions author="sam" commentId="55" summary={summary} />);
  expect(screen.getByText("👍 7")).toBeTruthy();
  expect(screen.getByText("❤️ 2")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

it("names the issue and viewer when confirming an issue reaction", async () => {
  const onAction = vi.fn().mockResolvedValue(true);
  render(
    <TooltipProvider>
      <CommentReactions
        author="sam"
        commentId="I_1"
        subject="issue"
        summary={summary}
        onAction={onAction}
      />
    </TooltipProvider>,
  );
  fireEvent.click(button("heart reactions on sam’s issue, 2"));
  expect(await screen.findByText(/sam’s issue as @casey/)).toBeTruthy();
  expect(onAction).not.toHaveBeenCalled();
  fireEvent.click(button("Remove on GitHub"));
  expect(onAction).toHaveBeenCalledWith({
    kind: "reaction",
    commentId: "I_1",
    revision: "seen",
    content: "heart",
    reacted: false,
  });
});
