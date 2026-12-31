import React from "react";
import { Button, MigrationDialog, Text, type MigrationSourceItem } from "../../../desktop/src";

export const meta = {
  name: "MigrationDialog",
  file: "patterns/MigrationDialog.tsx",
  about: "Focused two-step modal for selecting a migration source and previewing or importing data with batch Undo.",
  wide: false,
  order: 57,
};

const sources: MigrationSourceItem[] = [
  { id: "linear", title: "Linear", subtitle: "Import issues via personal API token or CSV", mark: "linear" },
  { id: "jira", title: "Jira Cloud", subtitle: "Import issues from a Jira project or export", mark: "jira" },
];

function MigrationDialogDemo() {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Import tasks</Button>
      <MigrationDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSelected(null);
        }}
        title="Import tasks"
        description="Choose where to import tasks from."
        sources={sources}
        selectedSourceId={selected}
        onSelectSource={setSelected}
        confirmLabel="Import"
        onConfirm={() => setOpen(false)}
      >
        <Text size="meta" tone="muted" wrap>
          Configure your source and preview items before importing.
        </Text>
      </MigrationDialog>
    </>
  );
}

export default function Example() {
  return <MigrationDialogDemo />;
}
