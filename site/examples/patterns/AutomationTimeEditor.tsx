import { useState } from "react";
import { AutomationTimeEditor, type AutomationScheduleValue } from "../../../desktop/src";

export const meta = {
  name: "AutomationTimeEditor",
  file: "patterns/AutomationTimeEditor.tsx",
  about: "Shared schedule picker for Bot automations supporting interval, daily, weekdays, monthly, and 5-field cron modes with timezone and next-run previews.",
  wide: false,
  order: 79,
};

export default function Example() {
  const [value, setValue] = useState<AutomationScheduleValue>({
    mode: "weekdays",
    intervalEvery: 30,
    intervalUnit: "minutes",
    time: "09:00",
    weekdays: ["mon", "wed", "fri"],
    dayOfMonth: 1,
    cron: "0 9 * * 1,3,5",
  });

  return (
    <div className="max-w-lg">
      <AutomationTimeEditor
        value={value}
        onChange={setValue}
        timezone="America/Los_Angeles (PST)"
        nextRuns={[
          "Mon, Dec 28 at 09:00",
          "Wed, Dec 30 at 09:00",
          "Fri, Jan 1 at 09:00",
        ]}
      />
    </div>
  );
}
