import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DatePickerMenu,
  MonthGrid,
  addDays,
  dayDate,
  dayLabel,
  dayString,
  parseDateQuery,
  weekStartOf,
} from "./DatePicker";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 10, 12));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const frame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

describe("day helpers", () => {
  it("round-trips days and steps through weeks", () => {
    expect(dayString(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(dayString(dayDate("2026-12-31"))).toBe("2026-12-31");
    expect(dayString(addDays(new Date(2026, 11, 30), 3))).toBe("2027-01-02");
    expect(dayString(weekStartOf(new Date(2026, 5, 10), 1))).toBe("2026-06-08");
    expect(dayString(weekStartOf(new Date(2026, 5, 10), 0))).toBe("2026-06-07");
    expect(dayString(weekStartOf(new Date(2026, 5, 10), 6))).toBe("2026-06-06");
    expect(dayLabel("2026-06-10")).toContain("10");
  });
});

describe("parseDateQuery", () => {
  const now = new Date(2026, 5, 10, 12);
  const parse = (query: string, options: Parameters<typeof parseDateQuery>[1] = {}) =>
    parseDateQuery(query, { now, ...options });

  it("reads named days", () => {
    expect(parse("")).toBeNull();
    expect(parse("   ")).toBeNull();
    expect(parse("Today")).toBe("2026-06-10");
    expect(parse("now")).toBe("2026-06-10");
    expect(parse("tmr")).toBe("2026-06-11");
    expect(parse("tomorrow")).toBe("2026-06-11");
    expect(parse("next week")).toBe("2026-06-15");
    expect(parse("next week", { weekStart: 0 })).toBe("2026-06-14");
    expect(parse("next month")).toBe("2026-07-01");
    expect(parse("weekend")).toBe("2026-06-13");
    expect(parse("this weekend", { now: new Date(2026, 5, 14) })).toBe("2026-06-14");
    expect(parse("weekend", { now: new Date(2026, 5, 13) })).toBe("2026-06-13");
  });

  it("uses today's clock when no day is given", () => {
    expect(parseDateQuery("today")).toBe("2026-06-10");
  });

  it("reads ISO days and refuses ones that don't exist", () => {
    expect(parse("2027-1-5")).toBe("2027-01-05");
    expect(parse("2026-02-30")).toBeNull();
  });

  it("reads days, weeks and months from now", () => {
    expect(parse("in 3 days")).toBe("2026-06-13");
    expect(parse("3d")).toBe("2026-06-13");
    expect(parse("2w")).toBe("2026-06-24");
    expect(parse("in 3 weeks")).toBe("2026-07-01");
    expect(parse("+1m")).toBe("2026-07-10");
    expect(parse("1 month", { now: new Date(2026, 0, 31) })).toBe("2026-02-28");
  });

  it("reads weekdays as the next one to come", () => {
    expect(parse("fri")).toBe("2026-06-12");
    expect(parse("this fri")).toBe("2026-06-12");
    expect(parse("on friday")).toBe("2026-06-12");
    expect(parse("wed")).toBe("2026-06-17");
    expect(parse("next fri")).toBe("2026-06-19");
    expect(parse("next mon")).toBe("2026-06-15");
    expect(parse("fri", { after: "2026-06-20" })).toBe("2026-06-26");
  });

  it("reads a month and day either way round, rolling past days to next year", () => {
    expect(parse("oct 21")).toBe("2026-10-21");
    expect(parse("Oct 21, 2028")).toBe("2028-10-21");
    expect(parse("21 October")).toBe("2026-10-21");
    expect(parse("3rd dec 2027")).toBe("2027-12-03");
    expect(parse("dec 3rd 2027")).toBe("2027-12-03");
    expect(parse("jan 3")).toBe("2027-01-03");
    expect(parse("feb 30")).toBeNull();
    expect(parse("31 feb 2027")).toBeNull();
  });

  it("gives null for words it doesn't know", () => {
    expect(parse("zz")).toBeNull();
    expect(parse("foo 3")).toBeNull();
    expect(parse("3 foo")).toBeNull();
    expect(parse("someday soon")).toBeNull();
  });
});

function ControlledGrid(props: Partial<React.ComponentProps<typeof MonthGrid>>) {
  const [month, setMonth] = React.useState(props.month ?? "2026-06-10");
  return (
    <MonthGrid
      label="Due date"
      onPick={() => {}}
      {...props}
      month={month}
      onMonthChange={(next) => {
        props.onMonthChange?.(next);
        setMonth(next);
      }}
    />
  );
}

describe("MonthGrid", () => {
  it("shows six weeks from the first day of the week, with today, the pick and the range", () => {
    const onPick = vi.fn();
    render(
      <ControlledGrid
        value="2026-06-12"
        min="2026-06-05"
        max="2026-06-25"
        marked={["2026-06-20", "2026-06-12"]}
        onPick={onPick}
      />,
    );
    const grid = screen.getByRole("grid", { name: "Due date" });
    const cells = screen.getAllByRole("gridcell");
    expect(cells).toHaveLength(42);
    expect(cells[0].getAttribute("data-day")).toBe("2026-06-01");
    expect(grid.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe("2026-06-12");
    expect(grid.querySelector('[aria-current="date"]')?.getAttribute("data-day")).toBe("2026-06-10");
    expect((grid.querySelector('[data-day="2026-06-04"]') as HTMLButtonElement).disabled).toBe(true);
    expect((grid.querySelector('[data-day="2026-06-26"]') as HTMLButtonElement).disabled).toBe(true);
    expect(grid.querySelector('[data-day="2026-06-12"]')?.getAttribute("tabindex")).toBe("0");
    fireEvent.click(grid.querySelector('[data-day="2026-06-15"]')!);
    expect(onPick).toHaveBeenCalledWith("2026-06-15");
  });

  it("starts the week on the person's own first day", () => {
    render(<ControlledGrid weekStart={0} />);
    expect(screen.getAllByRole("gridcell")[0].getAttribute("data-day")).toBe("2026-05-31");
  });

  it("moves a day, a week and a month with the keys, turning the month as it goes", async () => {
    const onMonthChange = vi.fn();
    render(<ControlledGrid value="2026-06-12" onMonthChange={onMonthChange} />);
    const grid = screen.getByRole("grid");
    const stop = () => grid.querySelector('[tabindex="0"]')?.getAttribute("data-day");
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(stop()).toBe("2026-06-13");
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(stop()).toBe("2026-06-20");
    fireEvent.keyDown(grid, { key: "ArrowLeft" });
    fireEvent.keyDown(grid, { key: "ArrowUp" });
    expect(stop()).toBe("2026-06-12");
    await frame();
    expect(document.activeElement?.getAttribute("data-day")).toBe("2026-06-12");
    expect(onMonthChange).not.toHaveBeenCalled();
    fireEvent.keyDown(grid, { key: "PageDown" });
    expect(onMonthChange).toHaveBeenLastCalledWith("2026-07-12");
    expect(stop()).toBe("2026-07-12");
    fireEvent.keyDown(grid, { key: "PageUp" });
    fireEvent.keyDown(grid, { key: "PageUp" });
    expect(onMonthChange).toHaveBeenLastCalledWith("2026-05-12");
    fireEvent.keyDown(grid, { key: "Home" });
    expect(stop()).toBe("2026-05-12");
  });

  it("keeps the last day of a shorter month when paging", () => {
    const onMonthChange = vi.fn();
    render(<ControlledGrid month="2026-01-31" value="2026-01-31" onMonthChange={onMonthChange} />);
    fireEvent.keyDown(screen.getByRole("grid"), { key: "PageDown" });
    expect(onMonthChange).toHaveBeenCalledWith("2026-02-28");
  });

  it("makes the focused day the tab stop and steps months with its buttons", () => {
    const onMonthChange = vi.fn();
    render(<ControlledGrid onMonthChange={onMonthChange} />);
    const grid = screen.getByRole("grid");
    expect(grid.querySelector('[tabindex="0"]')?.getAttribute("data-day")).toBe("2026-06-10");
    fireEvent.focus(grid.querySelector('[data-day="2026-06-03"]')!);
    expect(grid.querySelector('[tabindex="0"]')?.getAttribute("data-day")).toBe("2026-06-03");
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(onMonthChange).toHaveBeenLastCalledWith("2026-07-01");
    expect(screen.getByRole("grid").querySelector('[tabindex="0"]')?.getAttribute("data-day")).toBe("2026-07-01");
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(onMonthChange).toHaveBeenLastCalledWith("2026-05-01");
  });
});

function option(name: string | RegExp) {
  return screen.getByRole("option", { name });
}

function typeInto(text: string) {
  fireEvent.change(screen.getByRole("combobox"), { target: { value: text } });
}

describe("DatePickerMenu", () => {
  it("offers Today, Tomorrow, This weekend and Next week with their dates", () => {
    const onChange = vi.fn();
    render(<DatePickerMenu value="" onChange={onChange} placeholder="Set due date…" label="Due date" />);
    expect(screen.getByPlaceholderText("Set due date…").getAttribute("role")).toBe("combobox");
    expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
      `Today${dayLabel("2026-06-10")}`,
      `Tomorrow${dayLabel("2026-06-11")}`,
      `This weekend${dayLabel("2026-06-13")}`,
      `Next week${dayLabel("2026-06-15")}`,
      "Pick a date",
    ]);
    fireEvent.click(option(/^Tomorrow/));
    expect(onChange).toHaveBeenCalledWith("2026-06-11");
    fireEvent.click(option(/^Next week/));
    expect(onChange).toHaveBeenLastCalledWith("2026-06-15");
  });

  it("checks the picked day and offers Clear unless a day is required", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePickerMenu value="2026-06-11" onChange={onChange} placeholder="Due" label="Due date" />,
    );
    expect(option(/^Tomorrow/).getAttribute("data-checked")).toBe("true");
    expect(option(/^Today/).getAttribute("data-checked")).toBeNull();
    fireEvent.click(option("Clear"));
    expect(onChange).toHaveBeenCalledWith("");
    rerender(<DatePickerMenu value="2026-06-11" required onChange={onChange} placeholder="Due" label="Due date" />);
    expect(screen.queryByRole("option", { name: "Clear" })).toBeNull();
  });

  it("pins a typed day on top and narrows the presets to the words typed", () => {
    const onChange = vi.fn();
    render(<DatePickerMenu value="2026-06-12" onChange={onChange} placeholder="Due" label="Due date" />);
    typeInto("fri");
    const first = screen.getAllByRole("option")[0];
    expect(first.textContent).toBe(dayLabel("2026-06-12"));
    expect(first.getAttribute("data-checked")).toBe("true");
    fireEvent.click(first);
    expect(onChange).toHaveBeenCalledWith("2026-06-12");
    typeInto("week");
    expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
      `This weekend${dayLabel("2026-06-13")}`,
      `Next week${dayLabel("2026-06-15")}`,
      "Pick a date",
      "Clear",
    ]);
  });

  it("leaves out presets outside the range and says why a typed day can't be picked", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePickerMenu value="" min="2026-06-12" onChange={onChange} placeholder="Due" label="Due date" />,
    );
    expect(screen.queryByRole("option", { name: /^Today/ })).toBeNull();
    expect(screen.queryByRole("option", { name: /^Tomorrow/ })).toBeNull();
    typeInto("2026-06-11");
    const early = screen.getAllByRole("option")[0];
    expect(early.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(early);
    expect(onChange).not.toHaveBeenCalled();
    typeInto("fri");
    fireEvent.click(screen.getAllByRole("option")[0]);
    expect(onChange).toHaveBeenCalledWith("2026-06-12");
    rerender(<DatePickerMenu value="" max="2026-06-11" onChange={onChange} placeholder="Due" label="Due date" />);
    typeInto("oct 21");
    expect(screen.getAllByRole("option")[0].getAttribute("aria-disabled")).toBe("true");
    rerender(
      <DatePickerMenu
        value=""
        max="2026-06-11"
        rangeNote={(day) => `${day} is after the end`}
        onChange={onChange}
        placeholder="Due"
        label="Due date"
      />,
    );
    expect(screen.getAllByRole("option")[0].getAttribute("aria-disabled")).toBe("true");
  });

  it("drops This weekend when it is today", () => {
    vi.setSystemTime(new Date(2026, 5, 13, 12));
    render(<DatePickerMenu value="" onChange={() => {}} placeholder="Due" label="Due date" />);
    expect(screen.queryByRole("option", { name: /^This weekend/ })).toBeNull();
    expect(option(/^Today/)).toBeTruthy();
  });

  it("turns into a month grid and back with Escape or Back", () => {
    const onChange = vi.fn();
    render(
      <DatePickerMenu
        value="2026-06-12"
        onChange={onChange}
        placeholder="Due"
        label="Due date"
        footer="Starts Jun 2"
      />,
    );
    expect(screen.getByText("Starts Jun 2")).toBeTruthy();
    fireEvent.click(option("Pick a date"));
    const grid = screen.getByRole("grid", { name: "Due date" });
    expect(grid.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe("2026-06-12");
    expect(screen.getByText("Starts Jun 2")).toBeTruthy();
    fireEvent.click(grid.querySelector('[data-day="2026-06-18"]')!);
    expect(onChange).toHaveBeenCalledWith("2026-06-18");
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("grid").querySelector('[data-day="2026-07-15"]')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("grid"), { key: "Escape" });
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.getByRole("combobox")).toBeTruthy();
    fireEvent.click(option("Pick a date"));
    fireEvent.keyDown(screen.getByRole("grid"), { key: "Enter" });
    expect(screen.getByRole("grid")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back to the list" }));
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("opens its grid on today's month with no day picked", () => {
    render(<DatePickerMenu value="" onChange={() => {}} placeholder="Due" label="Start" />);
    fireEvent.click(option("Pick a date"));
    const grid = screen.getByRole("grid", { name: "Start" });
    expect(grid.querySelector('[aria-selected="true"]')).toBeNull();
    expect(grid.querySelector('[tabindex="0"]')?.getAttribute("data-day")).toBe("2026-06-10");
  });
});
