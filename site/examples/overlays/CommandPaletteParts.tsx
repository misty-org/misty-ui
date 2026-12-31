import {
  Command,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandPaletteFoot,
  CommandPaletteMatch,
  CommandPalettePreviewHeader,
  CommandPalettePreviewQuote,
  CommandPaletteSplit,
  FormFactorProvider,
  Kbd,
  PropertyList,
  Surface,
} from "../../../desktop/src";

export const meta = {
  name: "CommandPalette parts",
  file: "overlays/CommandPalette.tsx",
  about: "",
  wide: false,
  order: 15,
};

function CommandPaletteDemo() {
  return (
    <Surface tone="card" edge="hairline" radius="xl" className="grid gap-2 overflow-hidden p-2">
      <Command>
        <CommandPaletteInput placeholder="Search anything, or type an address" />
        <CommandPaletteSplit
          preview={
            <>
              <CommandPalettePreviewHeader title="Weekly plan" />
              <CommandPalettePreviewQuote>Ship the board tiles, then the launch video.</CommandPalettePreviewQuote>
              <PropertyList
                layout="info"
                items={[
                  { label: "Changed", value: "Monday" },
                  { label: "By", value: "Ana" },
                ]}
              />
            </>
          }
        >
          <CommandPaletteList>
            <CommandPaletteItem value="plan">
              <span>
                Weekly <CommandPaletteMatch>plan</CommandPaletteMatch>
              </span>
            </CommandPaletteItem>
            <CommandPaletteItem value="planner">
              <span>
                <CommandPaletteMatch>Plan</CommandPaletteMatch>ner
              </span>
            </CommandPaletteItem>
          </CommandPaletteList>
        </CommandPaletteSplit>
        <CommandPaletteFoot end={<span>Actions <Kbd size="micro">⇥</Kbd></span>}>
          <span>Open <Kbd size="micro">↵</Kbd></span>
          <span>New tab <Kbd size="micro">⌘↵</Kbd></span>
        </CommandPaletteFoot>
      </Command>
    </Surface>
  );
}

export default function Example() {
  return (
    <div className="grid gap-4">
      <CommandPaletteDemo />
      <FormFactorProvider value="touch" scope="local">
        <div className="w-80">
          <CommandPaletteDemo />
        </div>
      </FormFactorProvider>
    </div>
  );
}
