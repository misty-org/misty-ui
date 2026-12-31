import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BotExchangeCard } from "../desktop/src";

afterEach(cleanup);

describe("BotExchangeCard", () => {
  it("renders sender, receiver, kind, prompt, response, status, and expandable details", () => {
    render(
      <BotExchangeCard
        sender={{ name: "Planner Bot" }}
        receiver={{ name: "Research Bot" }}
        kind="asked"
        prompt="What are the rate limits on the sync API?"
        response="Up to 120 requests per minute per device."
        status="completed"
        taints={["private", "from_outside"]}
        device="Studio Mac"
        duration="14s"
        cost="$0.03"
      />,
    );

    expect(screen.getByText("Planner Bot")).toBeTruthy();
    expect(screen.getByText("Research Bot")).toBeTruthy();
    expect(screen.getByText("Asked")).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("What are the rate limits on the sync API?")).toBeTruthy();
    expect(screen.getByText("Up to 120 requests per minute per device.")).toBeTruthy();

    // Details are collapsed initially, then reveal taint labels, device, duration, and cost.
    const trigger = screen.getByRole("button", { name: "Details" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    expect(screen.getByText("Private")).toBeTruthy();
    expect(screen.getByText("From outside")).toBeTruthy();
    expect(screen.getByText("Studio Mac")).toBeTruthy();
    expect(screen.getByText("14s")).toBeTruthy();
    expect(screen.getByText("$0.03")).toBeTruthy();
  });

  it("renders Gave job kind and Working status", () => {
    render(
      <BotExchangeCard
        sender={{ name: "Coordinator Bot" }}
        receiver={{ name: "Build Bot" }}
        kind="gave_job"
        prompt="Run integration tests on the release branch."
        status="running"
      />,
    );

    expect(screen.getByText("Gave job")).toBeTruthy();
    expect(screen.getByText("Job")).toBeTruthy();
    expect(screen.getByText("Working")).toBeTruthy();
  });
});
