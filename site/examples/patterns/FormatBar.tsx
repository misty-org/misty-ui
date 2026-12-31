import { Bold, Code, Italic, Link, List, ListChecks, Strikethrough } from "lucide-react";
import { FormatBar, FormatBarGap, FormatButton } from "../../../desktop/src";

export const meta = {
  name: "FormatBar",
  file: "patterns/FormatBar.tsx",
  about: "",
  wide: false,
  order: 20,
};

export default function Example() {
  return (
    <FormatBar label="Format text">
      <FormatButton label="Bold" pressed onPress={() => undefined}>
        <Bold />
      </FormatButton>
      <FormatButton label="Italic" onPress={() => undefined}>
        <Italic />
      </FormatButton>
      <FormatButton label="Strikethrough" onPress={() => undefined}>
        <Strikethrough />
      </FormatButton>
      <FormatButton label="Code" onPress={() => undefined}>
        <Code />
      </FormatButton>
      <FormatBarGap />
      <FormatButton label="Bulleted list" onPress={() => undefined}>
        <List />
      </FormatButton>
      <FormatButton label="Checklist" onPress={() => undefined}>
        <ListChecks />
      </FormatButton>
      <FormatBarGap />
      <FormatButton label="Link" onPress={() => undefined}>
        <Link />
      </FormatButton>
    </FormatBar>
  );
}
