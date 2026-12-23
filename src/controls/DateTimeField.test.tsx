import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DateTimeField } from "./DateTimeField";

afterEach(cleanup);

const field = () => screen.getByLabelText("Modified") as HTMLInputElement;

it("shows and gives back a moment in this computer's time zone", () => {
  const onChange = vi.fn();
  const at = new Date(2026, 10, 3, 9, 5).getTime();
  render(<DateTimeField aria-label="Modified" value={at} onChange={onChange} />);
  expect(field().type).toBe("datetime-local");
  expect(field().value).toBe("2026-11-03T09:05");
  fireEvent.change(field(), { target: { value: "2026-12-01T18:30" } });
  expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1, 18, 30).getTime());
});

it("picks a day alone, from its start", () => {
  const onChange = vi.fn();
  render(<DateTimeField aria-label="Modified" value={null} onChange={onChange} dateOnly />);
  expect(field().type).toBe("date");
  expect(field().value).toBe("");
  fireEvent.change(field(), { target: { value: "2026-12-01" } });
  expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1).getTime());
});

it("gives null once it is cleared", () => {
  const onChange = vi.fn();
  render(<DateTimeField aria-label="Modified" value={0} onChange={onChange} />);
  fireEvent.change(field(), { target: { value: "" } });
  expect(onChange).toHaveBeenLastCalledWith(null);
});
