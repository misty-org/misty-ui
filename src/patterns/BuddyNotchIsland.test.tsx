import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BuddyNotchIsland } from "./BuddyNotchIsland";

describe("BuddyNotchIsland", () => {
  it("renders notch layout, live caption, and proactive notepad with explicit Confirm button", () => {
    const onConfirmProactive = vi.fn();
    const onDismissProactive = vi.fn();
    render(
      <BuddyNotchIsland
        hasNotch
        safeTop={34}
        value=""
        onValueChange={() => undefined}
        onSubmit={() => undefined}
        busy={false}
        listening={false}
        mode="background"
        onModeChange={() => undefined}
        caption={{ speaking: true, text: "Faraday's law relates changing magnetic flux to EMF." }}
        proactiveCards={[
          {
            id: "pro-1",
            title: "Triage Gmail (Work)",
            source: "connected_apps",
            accountLabel: "Work",
            summary: "3 unread urgent threads",
            planSteps: ["Summarize urgent messages", "Draft replies for review"],
            prompt: "Summarize my urgent work emails",
          },
        ]}
        onConfirmProactive={onConfirmProactive}
        onDismissProactive={onDismissProactive}
        onVoiceToggle={() => undefined}
        onStop={() => undefined}
        onClearAnnotations={() => undefined}
        onHide={() => undefined}
      />,
    );

    expect(screen.getByText(/Faraday's law/)).toBeTruthy();
    expect(screen.getByText("3 unread urgent threads")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));
    expect(onConfirmProactive).toHaveBeenCalledWith("pro-1");

    fireEvent.click(screen.getByRole("button", { name: /Skip/i }));
    expect(onDismissProactive).toHaveBeenCalledWith("pro-1");
  });
});
