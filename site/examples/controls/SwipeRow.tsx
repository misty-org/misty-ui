import { Archive, Pin, Trash2 } from "lucide-react";
import { FormFactorProvider, ListRow, RowGroup } from "../../../desktop/src";

export const meta = {
  name: "SwipeRow",
  file: "controls/SwipeRow.tsx",
  about:
    "Swipe a row sideways to show its actions; swipe it most of the way across to run the first. Try it on a touch screen.",
  order: 130,
};

export default function Example() {
  return (
    <FormFactorProvider value="touch" scope="local">
      <RowGroup className="w-90">
        <ListRow
          label="Pricing audit"
          description="Scout, 3 replies"
          onOpen={() => undefined}
          swipe={{
            leading: [{ label: "Pin", icon: Pin, onSelect: () => undefined }],
            trailing: [
              { label: "Archive", icon: Archive, onSelect: () => undefined },
              { label: "Delete", icon: Trash2, tone: "danger", onSelect: () => undefined },
            ],
          }}
        />
        <ListRow
          label="Launch plan"
          description="Ana, 1 reply"
          onOpen={() => undefined}
          swipe={{ trailing: [{ label: "Archive", icon: Archive, onSelect: () => undefined }] }}
        />
      </RowGroup>
    </FormFactorProvider>
  );
}
