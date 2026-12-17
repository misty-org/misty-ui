import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QuestionFiles } from "./QuestionPanel";

afterEach(cleanup);

it("sends each document action to its own question and shows the exact text as a preview", () => {
  const props = {
    question: "Which tasks?",
    files: [
      { name: "first.txt", text: "one" },
      { name: "second.txt", text: "<a>two</a>" },
    ],
    preparing: false,
    disabled: false,
    full: false,
    onAttach: vi.fn(),
    onRemove: vi.fn(),
  };
  const view = render(<QuestionFiles {...props} />);
  const attach = () =>
    screen.getByRole("button", { name: "Attach document to Which tasks?" });
  const remove = () =>
    screen.getByRole("button", { name: "Remove second.txt" });
  expect(screen.getByText("<a>two</a>").tagName).toBe("CODE");
  fireEvent.click(attach());
  expect(props.onAttach).toHaveBeenCalledOnce();
  view.rerender(<QuestionFiles {...props} full />);
  fireEvent.click(attach());
  fireEvent.click(remove());
  expect(props.onAttach).toHaveBeenCalledOnce();
  expect(props.onRemove).toHaveBeenCalledExactlyOnceWith(1);
  view.rerender(<QuestionFiles {...props} disabled preparing />);
  expect(screen.getByRole("status").textContent).toContain("Reading document");
  fireEvent.click(remove());
  fireEvent.click(attach());
  expect(props.onAttach).toHaveBeenCalledOnce();
  expect(props.onRemove).toHaveBeenCalledOnce();
});
