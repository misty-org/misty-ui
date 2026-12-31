import { cleanup, render, screen, within } from "@testing-library/react";
import { Copy, Reply } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";
import { AgentTurn, ChannelMessage, MessageTools, TooltipProvider, type MessageTool } from "../desktop/src";

afterEach(cleanup);

const copy: MessageTool = { id: "copy", icon: Copy, label: "Copy text", quick: true, onSelect: () => {} };
const reply: MessageTool = { id: "reply", icon: Reply, label: "Reply", onSelect: () => {} };
const sent = { time: "Today at 2:41 PM", dateTime: "2026-12-28T14:41:00Z" };

describe("a message's bar", () => {
  it("is hidden at rest in every kind of message", () => {
    render(
      <TooltipProvider>
        <ChannelMessage name="Ana" {...sent} tools={<MessageTools tools={[copy]} />}>
          Hi
        </ChannelMessage>
        <AgentTurn name="Misty" {...sent} tools={<MessageTools tools={[copy]} />}>
          Done
        </AgentTurn>
        <AgentTurn variant="prompt" outgoing name="You" {...sent} tools={<MessageTools tools={[copy]} />}>
          Go
        </AgentTurn>
      </TooltipProvider>,
    );
    const bars = screen.getAllByRole("toolbar", { name: "Message actions" });
    expect(bars).toHaveLength(3);
    for (const bar of bars) {
      expect(bar.classList.contains("[opacity:var(--message-extras,0)]")).toBe(true);
      expect(bar.classList.contains("[pointer-events:var(--message-extras-press,none)]")).toBe(true);
    }
  });

  it("holds an agent message's only time", () => {
    render(
      <TooltipProvider>
        <AgentTurn name="Misty" {...sent} tools={<MessageTools tools={[copy]} />}>
          Done
        </AgentTurn>
      </TooltipProvider>,
    );
    expect(screen.getAllByText(sent.time)).toHaveLength(1);
    expect(within(screen.getByRole("toolbar")).getByText(sent.time)).toBeTruthy();
  });

  it("offers ⋯ only for tools that aren't buttons already", () => {
    const { rerender } = render(<MessageTools tools={[copy]} />, { wrapper: TooltipProvider });
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
    rerender(<MessageTools tools={[copy, reply]} />);
    expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
  });
});
