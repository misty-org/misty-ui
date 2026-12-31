import { Image } from "lucide-react";
import { CollectionItems, type CollectionItem } from "../../../desktop/src";

export const meta = {
  name: "CollectionItems (grouped)",
  file: "patterns/collection/CollectionItems.tsx",
  about: "Photos under the month they were taken: each run of items sharing a group sits under its heading.",
  wide: true,
  order: 4,
};

const photo = (id: string, title: string, group: string): CollectionItem => ({
  id,
  title,
  icon: <Image />,
  tone: "violet",
  category: "Image",
  updated: group,
  group,
  onOpen: () => undefined,
});

const items: CollectionItem[] = [
  photo("1", "Harbor at dusk.jpg", "November 2026"),
  photo("2", "Market.heic", "November 2026"),
  photo("3", "Ferry.jpg", "November 2026"),
  photo("4", "First snow.jpg", "October 2026"),
  photo("5", "Lanterns.heic", "October 2026"),
];

export default function Example() {
  return <CollectionItems items={items} ordered view="grid" gridLayout="icons" />;
}
