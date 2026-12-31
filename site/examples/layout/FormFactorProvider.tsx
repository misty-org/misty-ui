import React from "react";
import {
  Button,
  ChoiceGroup,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormFactorProvider,
  Input,
} from "../../../desktop/src";

export const meta = {
  name: "FormFactorProvider",
  file: "lib/FormFactor.tsx",
  about:
    "The same Dialog, drawn for a touch screen: it rises as a bottom sheet, its buttons stacked across its width with the action last. The platform picks whose ways the touch pieces follow, iOS's or Android's, and their touch sizes.",
  order: 131,
};

function TouchDialogDemo({ platform }: { platform: "ios" | "android" }) {
  const [open, setOpen] = React.useState(false);
  return (
    <FormFactorProvider value="touch" platform={platform} scope="local">
      <Dialog open={open} onOpenChange={setOpen}>
        <Button onClick={() => setOpen(true)}>Rename on a phone</Button>
        <DialogContent size="sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Input aria-label="Name" defaultValue="Pricing audit" />
          </DialogBody>
          <DialogFooter>
            <Button variant="quiet" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormFactorProvider>
  );
}

export default function Example() {
  const [platform, setPlatform] = React.useState<"ios" | "android">("ios");
  return (
    <div className="flex flex-col items-start gap-4">
      <ChoiceGroup
        label="Platform"
        value={platform}
        onChange={setPlatform}
        options={[
          { value: "ios", label: "iOS" },
          { value: "android", label: "Android" },
        ]}
      />
      <TouchDialogDemo platform={platform} />
    </div>
  );
}
