import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../overlays/Tooltip";
import { DesktopCopilotBar, type DesktopCopilotBarProps } from "./DesktopCopilotBar";

afterEach(cleanup);

function renderBar(props: Partial<DesktopCopilotBarProps> = {}) {
  const base: DesktopCopilotBarProps = {
    value: "",
    onValueChange: vi.fn(),
    onSubmit: vi.fn(),
    busy: false,
    listening: false,
    engineId: "codex",
    engines: [
      { id: "codex", name: "Codex", installed: true },
      { id: "claude", name: "Claude Code", installed: false },
    ],
    mode: "background",
    driveConsent: false,
    privateMode: false,
    speakReplies: false,
    onEngineChange: vi.fn(),
    onModeChange: vi.fn(),
    onVoiceToggle: vi.fn(),
    onStop: vi.fn(),
    onClearAnnotations: vi.fn(),
    onHide: vi.fn(),
  };
  return render(
    <TooltipProvider>
      <DesktopCopilotBar {...base} {...props} />
    </TooltipProvider>,
  );
}

describe("DesktopCopilotBar", () => {
  it("submits typed commands and shows send button", () => {
    const onSubmit = vi.fn();
    renderBar({ value: "scroll down", onSubmit });
    const submit = screen.getByRole("button", { name: "Run command" });
    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith("scroll down");
  });

  it("shows stop button while busy and instant badge when done", () => {
    const onStop = vi.fn();
    const { rerender } = renderBar({ busy: true, status: "Drawing on screen…", onStop });
    fireEvent.click(screen.getByRole("button", { name: "Stop desktop copilot" }));
    expect(onStop).toHaveBeenCalledTimes(1);

    rerender(
      <TooltipProvider>
        <DesktopCopilotBar
          value=""
          onValueChange={vi.fn()}
          onSubmit={vi.fn()}
          busy={false}
          listening={false}
          status="Scrolled down"
          lastRoute="local"
          lastLatencyMs={18}
          engineId="codex"
          engines={[{ id: "codex", name: "Codex", installed: true }]}
          mode="background"
          onEngineChange={vi.fn()}
          onModeChange={vi.fn()}
          onVoiceToggle={vi.fn()}
          onStop={onStop}
          onClearAnnotations={vi.fn()}
          onHide={vi.fn()}
        />
      </TooltipProvider>,
    );
    expect(screen.getByText("Instant · 18 ms")).toBeTruthy();
  });

  it("toggles voice capture when idle with empty input", () => {
    const onVoiceToggle = vi.fn();
    renderBar({ onVoiceToggle });
    fireEvent.click(screen.getByRole("button", { name: "Start voice command" }));
    expect(onVoiceToggle).toHaveBeenCalledTimes(1);
  });

  it("shows start-of-action -> completed-action badge and expandable Six Clocks drawer", () => {
    renderBar({
      status: "Done",
      lastRoute: "engine",
      lastLatencyMs: 2450,
      timings: {
        vadPauseMs: 260,
        transcribeMs: 140,
        captureMs: 85,
        startOfActionMs: 1620,
        completedActionMs: 1940,
        totalMs: 2450,
      },
      lastClocks: {
        observationMs: 485,
        transportMs: 1,
        inferenceMs: 1135,
        dispatchMs: 1,
        appResponseMs: 320,
        feedbackMs: 510,
        startOfActionMs: 1620,
        completedActionMs: 1940,
        totalMs: 2450,
      },
    });
    const badge = screen.getByText("Codex · start 1.6 s → done 1.9 s");
    expect(badge).toBeTruthy();
    fireEvent.click(badge);
    expect(screen.getByText("Observation")).toBeTruthy();
    expect(screen.getByText("Inference")).toBeTruthy();
    expect(screen.getByText("App response")).toBeTruthy();
  });

  it("renders Freefall confirmation countdown pill and triggers Cancel / Now", () => {
    const onConfirmAction = vi.fn();
    const onCancelAction = vi.fn();
    renderBar({
      pendingConfirmation: {
        id: "cfm-1",
        summary: "Press cmd+delete",
        reason: "Confirm delete shortcut (cmd+delete).",
        expiresAtMs: Date.now() + 25_000,
      },
      onConfirmAction,
      onCancelAction,
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(onConfirmAction).toHaveBeenCalledWith("cfm-1");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancelAction).toHaveBeenCalledWith("cfm-1");
  });
});
