import { FileText, LayoutGrid, Table2 } from "lucide-react";
import { RailButton } from "../../../src";

export const meta = {
  name: "RailButton",
  file: "controls/RailButton.tsx",
  about: "A rail of pages, each icon with its name under it.",
  wide: false,
  order: 2,
};

export default function Example() {
  return (
    <nav aria-label="Pages" className="flex w-20 flex-col gap-1">
      <RailButton label="All" current>
        <LayoutGrid />
      </RailButton>
      <RailButton label="Docs">
        <FileText />
      </RailButton>
      <RailButton label="Sheets">
        <Table2 />
      </RailButton>
    </nav>
  );
}
