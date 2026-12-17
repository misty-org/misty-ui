import { FileCode } from "lucide-react";
import { PluginFileIcon, Text } from "../../../src";

export const meta = {
  name: "PluginFileIcon",
  file: "patterns/plugins/PluginFileIcon.tsx",
  about:
    "Use a file icon theme with a fallback when there is no matching icon.",
  order: 23,
};
export default function Example() {
  return (
    <div className="flex items-center gap-2">
      <PluginFileIcon name="main.ts">
        <FileCode className="size-4" />
      </PluginFileIcon>
      <Text>main.ts</Text>
    </div>
  );
}
