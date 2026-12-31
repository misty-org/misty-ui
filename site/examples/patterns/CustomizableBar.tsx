import React from "react";
import { Globe, Search, Terminal, Users } from "lucide-react";
import { CustomizableBar, IconButton, type BarLayout, } from "../../../desktop/src";

export const meta = {
  name: "CustomizableBar",
  file: "patterns/CustomizableBar.tsx",
  about: "Drag the items; right-click the bar to hide one.",
  wide: false,
  order: 15,
};

function CustomizableBarDemo() {
  const [layout, setLayout] = React.useState<BarLayout>({
    order: ["search", "terminal", "browser", "people"],
    hidden: [],
  });
  const bar = {
    search: {
      label: "Search",
      node: (
        <IconButton label="Search">
          <Search />
        </IconButton>
      ),
    },
    terminal: {
      label: "Terminal",
      node: (
        <IconButton label="Terminal">
          <Terminal />
        </IconButton>
      ),
    },
    browser: {
      label: "Browser",
      node: (
        <IconButton label="Browser">
          <Globe />
        </IconButton>
      ),
    },
    people: {
      label: "People",
      node: (
        <IconButton label="People">
          <Users />
        </IconButton>
      ),
    },
  };
  return (
    <CustomizableBar
      label="Right rail"
      axis="x"
      items={bar}
      layout={layout}
      onChange={setLayout}
      onReset={() => setLayout({ order: Object.keys(bar), hidden: [] })}
      className="gap-1"
    />
  );
}

export default function Example() {
  return <CustomizableBarDemo />;
}
