import { useState } from "react";
import { AddAppTile, AppLauncher, AppLauncherSection, AppLogoImage, AppTile, Button } from "../../../src";

const categories = [
  { title: "Design", apps: ["Sketch", "Photo", "Vector"] },
  { title: "Media", apps: ["Sound", "Film"] },
  { title: "Writing and docs", apps: ["Decks", "Words"] },
  { title: "Games", apps: ["Tables"] },
];

export const meta = {
  name: "AppLauncher",
  file: "patterns/home/AppLauncher.tsx",
  about: "",
  wide: false,
  order: 8,
};

export default function Example() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const words = query.toLowerCase();
  const shown = categories
    .map((category) => ({ ...category, apps: category.apps.filter((name) => name.toLowerCase().includes(words)) }))
    .filter((category) => category.apps.length);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open apps</Button>
      <AppLauncher
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        empty={!shown.length}
        grouped
      >
        {shown.map((category) => (
          <AppLauncherSection key={category.title} title={category.title} count={category.apps.length}>
            {category.apps.map((name) => (
              <AppTile key={name} mark={<AppLogoImage name={name} size="launcher" />} label={name} />
            ))}
          </AppLauncherSection>
        ))}
        {query ? null : (
          <AppLauncherSection>
            <AddAppTile />
          </AppLauncherSection>
        )}
      </AppLauncher>
    </>
  );
}
