// Adapted from Orca, Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import type { AutomationSchedulePreset } from "./automation_schedule";
export type AutomationTemplate = {
  id: string;
  category: string;
  label: string;
  description: string;
  name: string;
  prompt: string;
  preset: AutomationSchedulePreset;
  time?: string;
  dayOfWeek?: string;
};

export const automationScheduleTemplates: readonly AutomationTemplate[] = [
  {
    id: "repo-health-weekday",
    category: "Repo health",
    label: "Weekday repo audit",
    description:
      "Check dependencies, failing tests, and risky open changes each weekday.",
    name: "Weekday repo audit",
    prompt:
      "Review the repository health. Check dependency updates, failing tests, lint/typecheck status, and risky open changes. Summarize findings and suggest the next action.",
    preset: "weekdays",
    time: "09:00",
  },
  {
    id: "release-prep-weekly",
    category: "Release prep",
    label: "Release readiness",
    description:
      "Prepare a weekly release risk summary from the current project state.",
    name: "Release readiness review",
    prompt:
      "Prepare a release readiness summary. Look for blockers, unmerged risky changes, missing validation, and documentation gaps. End with a concise release/no-release recommendation.",
    preset: "weekly",
    time: "14:00",
    dayOfWeek: "4",
  },
  {
    id: "recurring-review-daily",
    category: "Recurring review",
    label: "Daily change review",
    description:
      "Scan recent work and call out correctness, UX, and test coverage risks.",
    name: "Daily change review",
    prompt:
      "Review recent changes in this workspace. Focus on correctness risks, UX regressions, missing tests, and follow-up tasks. Keep the report short and actionable.",
    preset: "daily",
    time: "16:30",
  },
  {
    id: "maintenance-hourly",
    category: "Maintenance",
    label: "Hourly queue check",
    description:
      "Look for stuck work, stale generated files, and failed local validation.",
    name: "Hourly maintenance check",
    prompt:
      "Check for stuck work, stale generated files, failing validation, and anything that needs human attention. Report only actionable issues.",
    preset: "hourly",
    time: "00:15",
  },
];
