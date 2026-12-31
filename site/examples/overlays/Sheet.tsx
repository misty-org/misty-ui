import React from "react";
import {
  Button,
  FormFactorProvider,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "../../../desktop/src";

export const meta = { name: "Sheet", file: "overlays/Sheet.tsx", about: "", wide: false, order: 12 };

function SheetDemo({ label }: { label: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <SheetContent className="w-105">
        <div className="grid gap-2 p-4">
          <SheetTitle>Details</SheetTitle>
          <SheetDescription>A sheet slides in from the side.</SheetDescription>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function Example() {
  return (
    <div className="flex gap-2">
      <SheetDemo label="Open sheet" />
      <FormFactorProvider value="touch" scope="local">
        <SheetDemo label="Open on a phone" />
      </FormFactorProvider>
    </div>
  );
}
