import React from "react";
import { Pencil, Pin, Trash2 } from "lucide-react";
import {
  ActionSheet,
  Button,
  FormFactorProvider,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from "../../../desktop/src";

export const meta = {
  name: "ActionSheet",
  file: "overlays/ActionSheet.tsx",
  about:
    "A phone's menu: the same MenuItem rows a dropdown holds, rising from the bottom, with a submenu as a page of its own and Cancel at the foot.",
  order: 131,
};

function ActionSheetDemo() {
  const [open, setOpen] = React.useState(false);
  const [notify, setNotify] = React.useState("all");
  return (
    <FormFactorProvider value="touch" scope="local">
      <Button onClick={() => setOpen(true)}>Open actions</Button>
      <ActionSheet open={open} onOpenChange={setOpen} label="Thread actions">
        <MenuItem icon={Pencil} label="Rename" />
        <MenuItem icon={Pin} label="Pin" />
        <MenuSubmenu label="Notifications">
          <MenuRadioGroup value={notify} onValueChange={setNotify}>
            <MenuRadioItem value="all" label="All messages" />
            <MenuRadioItem value="mentions" label="Only mentions" />
            <MenuRadioItem value="none" label="Nothing" />
          </MenuRadioGroup>
        </MenuSubmenu>
        <MenuSeparator />
        <MenuItem icon={Trash2} label="Delete" danger />
      </ActionSheet>
    </FormFactorProvider>
  );
}

export default function Example() {
  return <ActionSheetDemo />;
}
