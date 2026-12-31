import { WorkbenchItems } from "../../../desktop/src";
export const meta = {
  name: "WorkbenchItems",
  file: "navigation/workbench/WorkbenchItems.tsx",
  about: "Search, sort, filter and inspect work items.",
  wide: true,
  order: 18,
};
export default function Example() {
  return (
    <WorkbenchItems
      label="automations"
      empty="No schedules"
      dateHeading="Last run"
      rows={[
        {
          id: "one",
          name: "Check pull requests",
          status: "Enabled",
          subtitle: "Weekdays at 09:00 UTC",
          facets: { Computer: "Studio" },
          details: () => <span>Summarize open review requests.</span>,
        },
        {
          id: "two",
          name: "Review dependencies",
          status: "Paused",
          subtitle: "Every Monday",
          facets: { Computer: "Laptop" },
          details: () => <span>Check dependency changes.</span>,
        },
      ]}
    />
  );
}
