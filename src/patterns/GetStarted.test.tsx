import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ListTodo } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { GetStarted } from "./GetStarted";

afterEach(cleanup);

const steps = [
  { id: "1", label: "Make your first agent", icon: ListTodo, status: "done" as const, onSelect: vi.fn() },
  { id: "2", label: "Chat with your agent", icon: ListTodo, status: "todo" as const, onSelect: vi.fn() },
];

it("collapses step cards into a single strip in compact mode and expands on demand", () => {
  render(<GetStarted steps={steps} compact />);
  expect(screen.queryByText("Make your first agent")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Expand" }));
  expect(screen.getByText("Make your first agent")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Collapse" }));
  expect(screen.queryByText("Make your first agent")).toBeNull();
});
