import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AutomationSchedulePicker } from "../src/patterns/automations/AutomationSchedulePicker";
import {
  automationExpression,
  automationScheduleDraft,
} from "../src/patterns/automations/automation_schedule";

afterEach(cleanup);
function Form({ time }: { time: string }) {
  const [draft, setDraft] = useState({
    ...automationScheduleDraft("@hourly"),
    time,
  });
  return (
    <>
      <AutomationSchedulePicker
        enabled
        disabled={false}
        value={draft}
        onChange={setDraft}
      />
      <output>{automationExpression(draft)}</output>
    </>
  );
}
it.each(["", "09:30"])(
  "allows clearing and retyping minutes from %s",
  (time) => {
    render(<Form time={time} />);
    const minute = screen.getByLabelText(
      "Minute of the hour",
    ) as HTMLInputElement;
    const edit = (value: string) =>
      fireEvent.change(minute, { target: { value } });
    edit("");
    edit("5");
    expect(minute.value).toBe("5");
    expect(screen.getByRole("status").textContent).toBe("5 * * * *");
    edit("59");
    expect(screen.getByRole("status").textContent).toBe("59 * * * *");
    edit("67");
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.getByText("Enter a minute from 0 to 59.")).toBeTruthy();
    edit("4");
    fireEvent.blur(minute);
    expect(minute.value).toBe("04");
  },
);

it("shows the five live cron positions, including partially entered values, without labeling intervals as cron", () => {
  const picker = (customSchedule: string) => (
    <AutomationSchedulePicker
      enabled
      disabled={false}
      value={{
        preset: "custom",
        time: "09:00",
        dayOfWeek: "0",
        customSchedule,
      }}
      onChange={() => {}}
    />
  );
  const { rerender } = render(picker("*/15 09-18 * * 1-5"));
  const fields = screen.getByRole("group", { name: "Cron fields in UTC" });
  expect(fields.textContent).toBe("Minute*/15Hour09-18Day*Month*Weekday1-5");
  rerender(picker("0 9 *"));
  expect(fields.textContent).toContain("Month—Weekday—");
  expect(
    screen.getByLabelText("Repeat in UTC").getAttribute("aria-invalid"),
  ).toBe("true");
  rerender(picker("every:45m"));
  expect(
    screen.queryByRole("group", { name: "Cron fields in UTC" }),
  ).toBeNull();
  expect(
    screen.getByLabelText("Repeat in UTC").getAttribute("aria-invalid"),
  ).toBe("false");
});
