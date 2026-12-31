import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { AutomationTimeEditor, type AutomationScheduleValue } from "../desktop/src";

afterEach(cleanup);

function ControlledEditor({
  initial,
  error,
}: {
  initial?: Partial<AutomationScheduleValue>;
  error?: string;
}) {
  const [value, setValue] = React.useState<AutomationScheduleValue>({
    mode: "interval",
    intervalEvery: 15,
    intervalUnit: "minutes",
    time: "09:00",
    weekdays: ["mon", "wed", "fri"],
    dayOfMonth: 1,
    cron: "0 9 * * 1-5",
    ...initial,
  });

  return (
    <AutomationTimeEditor
      value={value}
      onChange={setValue}
      timezone="America/Los_Angeles (PST)"
      nextRuns={[
        "Mon, Dec 28 at 09:00",
        "Tue, Dec 29 at 09:00",
        "Wed, Dec 30 at 09:00",
        "Thu, Dec 31 at 09:00",
      ]}
      error={error}
    />
  );
}

describe("AutomationTimeEditor", () => {
  it("switches across Interval, Daily, Weekdays, Monthly, and Cron modes and shows timezone plus next 3 runs", () => {
    render(<ControlledEditor />);

    // Timezone and at most 3 preview runs are displayed.
    expect(screen.getByText("America/Los_Angeles (PST)")).toBeTruthy();
    expect(screen.getByText("Mon, Dec 28 at 09:00")).toBeTruthy();
    expect(screen.getByText("Tue, Dec 29 at 09:00")).toBeTruthy();
    expect(screen.getByText("Wed, Dec 30 at 09:00")).toBeTruthy();
    expect(screen.queryByText("Thu, Dec 31 at 09:00")).toBeNull();

    // Interval mode: stepper increments value and switches unit to Hours.
    expect(screen.getByRole("spinbutton", { name: "Interval count" }).getAttribute("aria-valuenow")).toBe("15");
    fireEvent.click(screen.getByRole("button", { name: "Increase Interval count" }));
    expect(screen.getByRole("spinbutton", { name: "Interval count" }).getAttribute("aria-valuenow")).toBe("16");
    fireEvent.click(screen.getByRole("radio", { name: "Hours" }));
    expect(screen.getByRole("radio", { name: "Hours" }).getAttribute("aria-checked")).toBe("true");

    // Daily mode shows run time input.
    fireEvent.click(screen.getByRole("radio", { name: "Daily" }));
    const dailyTime = screen.getByLabelText("Run time") as HTMLInputElement;
    expect(dailyTime.value).toBe("09:00");
    fireEvent.change(dailyTime, { target: { value: "10:30" } });
    expect(dailyTime.value).toBe("10:30");

    // Weekdays mode shows TogglePills and toggles days.
    fireEvent.click(screen.getByRole("radio", { name: "Weekdays" }));
    const tue = screen.getByRole("button", { name: "Tue" });
    expect(tue.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(tue);
    expect(tue.getAttribute("aria-pressed")).toBe("true");

    // Monthly mode shows day-of-month stepper.
    fireEvent.click(screen.getByRole("radio", { name: "Monthly" }));
    const dom = screen.getByRole("spinbutton", { name: "Day of month" });
    expect(dom.getAttribute("aria-valuenow")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Increase Day of month" }));
    expect(dom.getAttribute("aria-valuenow")).toBe("2");

    // Cron mode shows 5-field cron input.
    fireEvent.click(screen.getByRole("radio", { name: "Cron" }));
    const cron = screen.getByLabelText("Cron expression") as HTMLInputElement;
    expect(cron.value).toBe("0 9 * * 1-5");
    fireEvent.change(cron, { target: { value: "30 8 * * *" } });
    expect(cron.value).toBe("30 8 * * *");
  });

  it("renders validation errors on the cron expression field", () => {
    render(<ControlledEditor initial={{ mode: "cron" }} error="Use five space-separated fields." />);
    expect(screen.getByText("Use five space-separated fields.")).toBeTruthy();
  });
});
