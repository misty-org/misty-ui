import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ProjectSessionImportDialog, TooltipProvider } from "../src";
const ops = {
  onClose: vi.fn(),
  onRead: vi.fn(),
  onScan: vi.fn(),
  onChange: vi.fn(),
  onBack: vi.fn(),
};
const first = {
  id: "one",
  title: "Existing",
  provider: "Codex",
  saved: true,
  modifiedMs: 1783456789123,
};
const second = {
  ...first,
  id: "two",
  title: "Other",
  provider: "Pi",
  saved: false,
};
const view = {
  ...ops,
  project: "Private project",
  folder: "/local",
  rows: [first, second],
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("filters sources and saved sessions without opening a transcript", () => {
  render(
    <TooltipProvider>
      <ProjectSessionImportDialog {...view} />
    </TooltipProvider>,
  );
  const filter = screen.getByRole("searchbox", { name: "Find sessions" });
  fireEvent.change(filter, { target: { value: "pi" } });
  expect(screen.queryByText("Existing")).toBeNull();
  fireEvent.change(filter, { target: { value: "" } });
  fireEvent.click(screen.getByRole("radio", { name: "Added to project (1)" }));
  expect(screen.queryByText("Other")).toBeNull();
  expect(ops.onRead).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Review Existing" }));
  expect(ops.onRead).toHaveBeenCalledExactlyOnceWith("one");
});
it("renders literal text in pages, keeps the transcript off screen during access validation", () => {
  const transcript = {
    title: "Notes",
    id: first.id,
    messages: Array.from({ length: 101 }, (_, i) => ({
      role: "user" as const,
      text: "<script>example(" + i + ")</script>",
    })),
  };
  const node = render(
    <TooltipProvider>
      <ProjectSessionImportDialog {...view} transcript={transcript} />
    </TooltipProvider>,
  );
  expect(screen.getByText(transcript.messages[0]!.text)).toBeTruthy();
  expect(screen.queryByText(transcript.messages[100]!.text)).toBeNull();
  fireEvent.click(screen.getByText("Show more messages"));
  expect(screen.getByText(transcript.messages[100]!.text)).toBeTruthy();
  expect(
    screen
      .getByLabelText("Local transcript")
      .querySelector("script,iframe,img,a"),
  ).toBeNull();
  node.rerender(
    <TooltipProvider>
      <ProjectSessionImportDialog
        {...view}
        transcript={transcript}
        pending="check"
      />
    </TooltipProvider>,
  );
  expect(screen.queryByLabelText("Local transcript")).toBeNull();
});

it("shows Continue in Misty only for resumable unbound sessions and Open thread when already bound", () => {
  const onPrepare = vi.fn();
  const onImport = vi.fn();
  const onOpenThread = vi.fn();
  const piTranscript = {
    id: second.id,
    title: "Pi notes",
    canResume: false,
    messages: [{ role: "user" as const, text: "hello" }],
  };
  const viewNode = render(
    <TooltipProvider>
      <ProjectSessionImportDialog
        {...view}
        transcript={piTranscript}
        onPrepare={onPrepare}
        onImport={onImport}
        onOpenThread={onOpenThread}
      />
    </TooltipProvider>,
  );
  expect(screen.getByText(/Read-only session/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Continue in Misty" })).toBeNull();

  const codexTranscript = {
    id: first.id,
    title: "Codex notes",
    canResume: true,
    messages: [{ role: "user" as const, text: "hello" }],
  };
  viewNode.rerender(
    <TooltipProvider>
      <ProjectSessionImportDialog
        {...view}
        transcript={codexTranscript}
        onPrepare={onPrepare}
        onImport={onImport}
        onOpenThread={onOpenThread}
      />
    </TooltipProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Continue in Misty" }));
  expect(onPrepare).toHaveBeenCalledExactlyOnceWith(first.id);

  viewNode.rerender(
    <TooltipProvider>
      <ProjectSessionImportDialog
        {...view}
        transcript={codexTranscript}
        resume={{ targets: [{ id: "ch-1", name: "Codex Personal" }] }}
        onPrepare={onPrepare}
        onImport={onImport}
        onOpenThread={onOpenThread}
      />
    </TooltipProvider>,
  );
  expect(screen.getByText("Continue in a private thread")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Import into Personal" }).hasAttribute("disabled")).toBe(
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to transcript" }));
  expect(ops.onBack).toHaveBeenCalledOnce();

  viewNode.rerender(
    <TooltipProvider>
      <ProjectSessionImportDialog
        {...view}
        transcript={codexTranscript}
        resume={{ targets: [], imported: { threadId: "t-1", name: "Codex Personal" } }}
        onPrepare={onPrepare}
        onImport={onImport}
        onOpenThread={onOpenThread}
      />
    </TooltipProvider>,
  );
  expect(screen.getByText(/already has a private thread with Codex Personal/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Open thread" }));
  expect(onOpenThread).toHaveBeenCalledExactlyOnceWith(first.id);
});
