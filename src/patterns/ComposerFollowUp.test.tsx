// Keyboard cases adapted from T3 Code composer-logic.test.ts (3230a8a3, MIT).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { composerSubmissionIntentForKey } from "./ComposerFollowUp";
import { ToolRow } from "./ToolTimeline";
import { FormatButton } from "./FormatBar";

afterEach(cleanup);
const enter = {
  key: "Enter",
  keyCode: 13,
  repeat: false,
  altKey: false,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
};
it.each(["MacIntel", "Linux"])(
  "respects the shortcut, modifier and composition on %s",
  (platform) => {
    const mod = {
      ...enter,
      ctrlKey: platform === "Linux",
      metaKey: platform === "MacIntel",
    };
    const base = { prompt: "one", platform, canQueue: true };
    expect(composerSubmissionIntentForKey({ ...base, event: enter })).toBe(
      "steer",
    );
    expect(composerSubmissionIntentForKey({ ...base, event: mod })).toBe(
      "queue",
    );
    for (const [sendShortcut, prompt] of [
      ["mod-enter", "one"],
      ["mod-enter-multiline", "a\rb"],
      ["mod-enter-multiline", "a\nb"],
    ] as const) {
      const input = {
        ...base,
        sendShortcut,
        prompt,
        followUpBehavior: "queue" as const,
      };
      expect(
        composerSubmissionIntentForKey({ ...input, event: enter }),
      ).toBeNull();
      expect(composerSubmissionIntentForKey({ ...input, event: mod })).toBe(
        "queue",
      );
      expect(
        composerSubmissionIntentForKey({
          ...input,
          event: { ...mod, shiftKey: true },
        }),
      ).toBe("steer");
      expect(
        composerSubmissionIntentForKey({
          ...input,
          canQueue: false,
          event: mod,
        }),
      ).toBe("send");
      expect(
        composerSubmissionIntentForKey({
          ...input,
          canQueue: false,
          event: { ...mod, shiftKey: true },
        }),
      ).toBeNull();
      for (const ignored of [
        { repeat: true },
        { isComposing: true },
        { keyCode: 229 },
        { altKey: true },
      ]) {
        expect(
          composerSubmissionIntentForKey({
            ...input,
            event: { ...mod, ...ignored },
          }),
        ).toBeNull();
      }
    }
  },
);
it("opens one alternate view per modifier or middle click and ignores right clicks", () => {
  const primary = vi.fn(),
    alternate = vi.fn();
  render(
    <>
      <ToolRow name="Helper" onToggle={primary} onAlternateToggle={alternate} />
      <FormatButton
        label="Side chat"
        onPress={primary}
        onAlternatePress={alternate}
      >
        Side chat
      </FormatButton>
    </>,
  );
  for (const row of screen.getAllByRole("button")) {
    fireEvent.click(row);
    fireEvent.click(
      row,
      navigator.platform.includes("Mac")
        ? { metaKey: true }
        : { ctrlKey: true },
    );
    fireEvent(row, new MouseEvent("auxclick", { button: 1, bubbles: true }));
    fireEvent(row, new MouseEvent("auxclick", { button: 2, bubbles: true }));
  }
  expect(primary).toHaveBeenCalledTimes(2);
  expect(alternate).toHaveBeenCalledTimes(4);
});
