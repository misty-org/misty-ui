import { useState } from "react";
import { PluginReview } from "../../../src";

export const meta = {
  name: "PluginReview",
  file: "patterns/plugins/PluginCatalog.tsx",
  about:
    "An unavailable execution profile prevents installation without hiding its requested permissions.",
  wide: true,
  order: 21,
};
export default function ReviewExample() {
  const [message, setMessage] = useState<string>();
  return (
    <PluginReview
      entry={{
        id: "example",
        source: "Local file",
        name: "Task panel",
        version: "1.0.0",
        tags: ["Panel"],
      }}
      profile="sandboxed-ui"
      permissions={["workspace:read"]}
      warnings={[]}
      blocked={["This plugin requires an isolated runtime."]}
      contributions={[{ label: "My tasks", detail: "Panel" }]}
      error={message}
      onClose={() =>
        setMessage("Return to the catalog to review another plugin.")
      }
      onInstall={() => {}}
    />
  );
}
