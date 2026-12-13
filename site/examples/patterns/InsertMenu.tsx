import { Heading, History, Image, Lightbulb, List, Pilcrow, Table, Type } from "lucide-react";
import { InsertChip, InsertFoot, InsertGroup, InsertMenu, InsertRow, InsertTile, InsertVariants, Kbd, Surface } from "../../../src";

export const meta = {
  name: "InsertMenu",
  file: "patterns/InsertMenu.tsx",
  about: "",
  wide: false,
  order: 61,
};

const none = () => undefined;

export default function Example() {
  return (
    <Surface tone="card" edge="hairline" radius="xl" className="w-90">
      <InsertMenu
        label="Insert a block"
        title="What do you want to insert?"
        hint="Type to search"
        foot={<InsertFoot hints={[{ keys: ["↑", "↓"], words: "move" }, { keys: ["↵"], words: "insert" }, { keys: ["esc"], words: "close" }]} />}
      >
        <InsertGroup title="Quick insert" layout="tiles">
          <InsertTile icon={Type} label="Text" selected onPress={none} />
          <InsertTile icon={Heading} label="Heading" selected={false} onPress={none} />
          <InsertTile icon={List} label="List" selected={false} onPress={none} />
          <InsertTile icon={Image} label="Image" selected={false} onPress={none} />
          <InsertTile icon={Table} label="Table" selected={false} onPress={none} />
        </InsertGroup>
        <InsertGroup title="Recent" icon={History} layout="chips" action={{ label: "Clear", onPress: none }}>
          <InsertChip icon={List} label="Checklist" selected={false} onPress={none} />
        </InsertGroup>
        <InsertGroup title="Start from a goal" icon={Lightbulb} layout="chips">
          <InsertChip label="Track tasks" selected={false} onPress={none} />
          <InsertChip label="Write notes" selected={false} onPress={none} />
        </InsertGroup>
        <InsertGroup title="Explore">
          <InsertRow icon={Pilcrow} label="Content" title="Content" line="Text, headings, lists" end="7" more="" selected={false} onPress={none} />
          <InsertRow
            icon={Heading}
            label="Heading"
            title="Heading"
            line="Heading 2"
            end={<InsertVariants value="2" onPick={none} items={[{ id: "1", label: "Heading 1", text: "H1" }, { id: "2", label: "Heading 2", text: "H2" }, { id: "3", label: "Heading 3", text: "H3" }]} />}
            selected={false}
            onPress={none}
          />
          <InsertRow icon={Table} label="Divider" title="Divider" line="Separate sections" end={<Kbd size="micro">---</Kbd>} selected={false} onPress={none} />
        </InsertGroup>
      </InsertMenu>
    </Surface>
  );
}
