import { useState } from "react";
import { AddAppTile, AppLauncher, AppLogoImage, AppTile, Button } from "../../../src";

const categories = [
  { id: "design", name: "Design" },
  { id: "media", name: "Media" },
  { id: "docs", name: "Writing and docs" },
  { id: "games", name: "Games" },
];

const apps = [
  { name: "Decks", category: "docs" },
  { name: "Film", category: "media" },
  { name: "Photo", category: "design" },
  { name: "Sketch", category: "design" },
  { name: "Sound", category: "media" },
  { name: "Tables", category: "games" },
  { name: "Vector", category: "design" },
  { name: "Words", category: "docs" },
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
  const [category, setCategory] = useState<string>();
  const words = query.toLowerCase();
  const shown = apps.filter(
    (app) => (!category || app.category === category) && app.name.toLowerCase().includes(words),
  );
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open apps</Button>
      <AppLauncher
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
        empty={!shown.length && Boolean(query)}
      >
        {shown.map((app) => (
          <AppTile key={app.name} mark={<AppLogoImage name={app.name} size="launcher" />} label={app.name} />
        ))}
        {query ? null : <AddAppTile />}
      </AppLauncher>
    </>
  );
}
