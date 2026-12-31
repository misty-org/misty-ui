import { Disclosure, Text } from "../../../desktop/src";

export const meta = { name: "Disclosure", file: "layout/Disclosure.tsx", about: "Collapsible sections and sidebar rows.", wide: false, order: 10 };

export default function Example() {
  return (
    <div className="grid w-96 gap-6">
      <div className="flex flex-col gap-0.5">
        <Disclosure title="Can I host it myself?" defaultOpen>
          Yes, with every feature.
        </Disclosure>
        <Disclosure title="Where do agents run?">On your own computer.</Disclosure>
      </div>
      <Disclosure kind="row" title="Getting started" defaultOpen>
        <Text size="control" tone="muted">
          Quickstart
        </Text>
      </Disclosure>
    </div>
  );
}
