import { useState } from "react";
import { AnchorAt, Button, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, MenuItem } from "../../../src";

export const meta = {
  name: "AnchorAt",
  file: "overlays/AnchorAt.tsx",
  about: "",
  wide: false,
  order: 90,
};

export default function Example() {
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  return (
    <>
      <Button
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setRect({ left: box.right + 9, top: box.top, width: 1, height: box.height });
        }}
      >
        Open a menu beside this
      </Button>
      <DropdownMenu open={Boolean(rect)} onOpenChange={(open) => (open ? undefined : setRect(null))}>
        <DropdownMenuTrigger asChild>
          <AnchorAt rect={rect ?? { left: 0, top: 0, width: 0, height: 0 }} />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <MenuItem label="Duplicate" />
          <MenuItem label="Delete" danger />
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
