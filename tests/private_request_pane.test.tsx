import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import {
  PrivateRequestPane,
  WorkbenchMentionActions,
} from "../src/patterns/channel/PrivateRequestPane";

afterEach(cleanup);
it("requires explicit actions for opening, running and returning a draft", () => {
  const onOpen = vi.fn();
  const props = {
    agent: "Scout",
    destination: "#launch",
    prompt: "Plan",
    result: "Ready",
    onChange: vi.fn(),
    onBack: vi.fn(),
    onRun: vi.fn(),
    onReturn: vi.fn(),
  };
  const { rerender } = render(
    <WorkbenchMentionActions
      agents={[{ name: "Scout", id: "a" }]}
      onOpen={onOpen}
    />,
  );
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Open in Workbench" }));
  expect(onOpen).toHaveBeenCalledWith("a");
  rerender(<PrivateRequestPane {...props} status="draft" />);
  fireEvent.keyDown(screen.getByLabelText("Agent request"), { key: "Enter" });
  expect(props.onRun).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Run locally" }));
  expect(props.onRun).toHaveBeenCalledOnce();
  rerender(
    <PrivateRequestPane
      {...props}
      status="running"
      approvals={<span>Approve edit</span>}
    />,
  );
  expect(screen.getByText("Approve edit")).toBeTruthy();
  rerender(<PrivateRequestPane {...props} status="review" />);
  expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
  expect(props.onReturn).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Use draft in chat" }));
  expect(props.onReturn).toHaveBeenCalledOnce();
});
it("protects newer drafts and prevents oversized returns", () => {
  const props = {
    agent: "Scout",
    destination: "#launch",
    prompt: "Plan",
    result: "Ready",
    onChange: vi.fn(),
    onBack: vi.fn(),
    onRun: vi.fn(),
    onReturn: vi.fn(),
  };
  const { rerender } = render(
    <PrivateRequestPane {...props} status="review" warning="Draft changed." />,
  );
  fireEvent.click(screen.getByText("Use draft in chat"));
  rerender(
    <PrivateRequestPane {...props} status="review" result={"a".repeat(3001)} />,
  );
  fireEvent.click(screen.getByText("Use draft in chat"));
  expect(props.onReturn).not.toHaveBeenCalled();
});
