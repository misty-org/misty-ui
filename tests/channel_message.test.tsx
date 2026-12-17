import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ChannelMessage, TooltipProvider } from "../src";

afterEach(cleanup);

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
      <ChannelMessage name="Ada" time="10:44 PM" dateTime="2026-12-16T22:44:00Z">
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
