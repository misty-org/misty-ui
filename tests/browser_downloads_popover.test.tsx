import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BrowserDownloadsPopover } from "../src/patterns/BrowserDownloadsPopover";

describe("BrowserDownloadsPopover", () => {
  it("displays active download count and controls", async () => {
    const onPause = vi.fn();
    const onCancel = vi.fn();
    const onClearCompleted = vi.fn();

    render(
      <BrowserDownloadsPopover
        downloads={[
          {
            id: "dl-1",
            suggestedName: "archive.zip",
            destinationPath: "/tmp/archive.zip",
            receivedBytes: 5120,
            totalBytes: 10240,
            percentComplete: 50,
            state: "inProgress",
            agentId: "claude",
          },
        ]}
        onPause={onPause}
        onCancel={onCancel}
        onClearCompleted={onClearCompleted}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Downloads (1)" }));
    expect(await screen.findByText("archive.zip")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Pause archive.zip" }));
    expect(onPause).toHaveBeenCalledWith("dl-1");

    fireEvent.click(screen.getByRole("button", { name: "Cancel archive.zip" }));
    expect(onCancel).toHaveBeenCalledWith("dl-1");
  });
});
