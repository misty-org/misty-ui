import React from "react";
import { Folder, Plus } from "lucide-react";
import { SearchablePicker } from "../../../desktop/src";

export const meta = {
  name: "SearchablePicker",
  file: "overlays/SearchablePicker.tsx",
  about: "",
  wide: false,
  order: 6,
};

function SearchablePickerDemo() {
  const [value, setValue] = React.useState("Launch notes");
  return (
    <SearchablePicker
      label="Folder"
      icon={Folder}
      value={value}
      searchLabel="Find a folder"
      emptyLabel="No folders match"
      onPick={setValue}
      options={["Launch notes", "Budget", "Photos", "Recipes"].map((folder) => ({
        value: folder,
        label: folder,
      }))}
      actions={[{ icon: Plus, label: "Lend a folder", onSelect: () => undefined }]}
    />
  );
}

export default function Example() {
  return <SearchablePickerDemo />;
}
