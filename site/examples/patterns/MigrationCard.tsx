import { MigrationCard } from "../../../desktop/src";

export const meta = {
  name: "MigrationCard",
  file: "patterns/MigrationCard.tsx",
  about: "Quiet sidebar footer card inviting users to bring existing projects, tasks, workflows, calendars, notes, bookmarks, or channels into Misty.",
  wide: false,
  order: 56,
};

export default function Example() {
  return (
    <div className="max-w-64">
      <MigrationCard
        marks={["linear", "jira", "github", "gitlab", "trello", "asana", "notion", "todoist"]}
        title="Bring your tasks to Misty"
        description="Import issues from Linear, Jira, GitHub, Trello, or CSV files."
        ctaLabel="Import tasks"
        onAction={() => {}}
        onDismiss={() => {}}
      />
    </div>
  );
}
