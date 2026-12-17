import { useState } from "react";
import {
  PluginCatalog,
  PluginReview,
  type PluginCardEntry,
} from "../../../src";

export const meta = {
  name: "PluginCatalog",
  file: "patterns/plugins/PluginCatalog.tsx",
  about:
    "Open a plugin to review its access and contributions before installing.",
  wide: true,
  order: 20,
};
export default function CatalogExample() {
  const [enabled, setEnabled] = useState<boolean>();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string>();
  const entry: PluginCardEntry = {
    id: "history",
    name: "Workspace history",
    source: "Misty",
    version: "1.0.0",
    description: "Jump back or forward from the status bar.",
    tags: ["Commands", "Status bar"],
    enabled,
  };
  return open ? (
    <PluginReview
      entry={entry}
      profile="declarative"
      warnings={[]}
      permissions={[]}
      blocked={[]}
      contributions={[
        { label: "Go back", detail: "Command" },
        { label: "Go forward", detail: "Command" },
      ]}
      onClose={() => setOpen(false)}
      onInstall={
        enabled === undefined
          ? () => {
              setEnabled(true);
              setOpen(false);
            }
          : undefined
      }
      onToggle={enabled !== undefined ? () => setEnabled(!enabled) : undefined}
      onRemove={
        enabled !== undefined
          ? async () => {
              setEnabled(undefined);
              setOpen(false);
            }
          : undefined
      }
    />
  ) : (
    <PluginCatalog
      entries={[entry]}
      onOpen={() => setOpen(true)}
      error={note}
      onRefresh={() => setNote(undefined)}
      onImport={() => setNote("Open Misty to install a local plugin.")}
    />
  );
}
