import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Surface } from "../display/Surface";
import { PlaceholderIcon } from "./PlaceholderIcon";
import { LogoInitial, LogoPlate } from "./LogoFallbacks";
import type { MarkRender } from "./Mark";

/** Where an app's logo shows: a tab (`tab`, 22.5px), a menu row (the glyph's size), a sidebar row, the apps launcher, a directory card or store tile, a store row or card (`item`, 45px), a big tile, a store item's details (`sheet`, 72px), a hero. */
export type AppLogoSize =
  "glyph" | "tab" | "row" | "index" | "launcher" | "card" | "item" | "tile" | "sheet" | "hero";
const sizePx: Record<AppLogoSize, number> = {
  glyph: 18,
  tab: 22.5,
  row: 20,
  index: 36,
  launcher: 56,
  card: 48,
  item: 45,
  tile: 64,
  sheet: 72,
  hero: 126,
};

/**
 * A third-party app's own icon, as its maker drew it (already on its own tile), at the size an app's logo has in
 * `AppLogoSize`. `render` is the registry entry's `icon_render`, by the marks registry's rules: `color` (the
 * default) as drawn, `theme` for a one-color icon that follows the theme, `plate-dark` or `plate-light` on a
 * small plate where it would disappear. Until the icon is there, or if it can't load, the app's initial shows.
 * `crop` is the registry entry's `icon_crop`: the share of each edge that is margin around the icon's art (a
 * dark tile around a small mark), cut away so the art fills the logo. Pass it where the logo shows at the
 * glyph's or the tab's size, so a tab's logo reads as large as the faces and favicons beside it.
 */
export function AppLogoImage({
  src,
  name,
  size = "row",
  render = "color",
  crop = 0,
}: {
  src?: string;
  name: string;
  size?: AppLogoSize;
  render?: MarkRender;
  crop?: number;
}) {
  const [failed, setFailed] = useState(false);
  const px = sizePx[size];
  const cut = Math.min(0.4, Math.max(0, crop));
  const drawn = cut ? px / (1 - cut * 2) : px;
  if (!src || failed) return <LogoInitial name={name} size={px} />;
  const image = (
    <img
      src={src}
      alt=""
      width={drawn}
      height={drawn}
      data-app-logo-image={name}
      onError={() => setFailed(true)}
      style={
        render === "theme"
          ? { display: "none" }
          : {
              display: "block",
              flexShrink: 0,
              maxWidth: "none",
              margin: cut ? (px - drawn) / 2 : undefined,
            }
      }
    />
  );
  if (render === "theme") {
    const mask = `url("${src}") center / ${drawn}px ${drawn}px no-repeat`;
    return (
      <span
        data-app-logo-image={name}
        style={{
          display: "block",
          flexShrink: 0,
          width: px,
          height: px,
          WebkitMask: mask,
          mask,
          backgroundColor: "light-dark(#000, #fff)",
        }}
      >
        {image}
      </span>
    );
  }
  const framed = cut ? (
    <span
      style={{ display: "block", flexShrink: 0, width: px, height: px, overflow: "hidden", borderRadius: "var(--radius-sm)" }}
    >
      {image}
    </span>
  ) : (
    image
  );
  if (render === "color") return framed;
  return <LogoPlate plate={render === "plate-dark" ? "dark" : "light"}>{framed}</LogoPlate>;
}

/**
 * The logo of one of Misty's own apps (Chat, Projects, Artifacts), which come with Misty and have
 * no artwork from a maker: the app's own glyph (`spaceIcons`), at the larger placeholder size, on a
 * neutral tile of an app logo's size, so it sits in a launcher's grid beside the logos of installed
 * apps. A third-party app's icon is `AppLogoImage`.
 */
export function MistyAppLogo({
  icon,
  size = "launcher",
}: {
  icon: LucideIcon;
  size?: AppLogoSize;
}) {
  const px = sizePx[size];
  return (
    <Surface
      tone="faint"
      radius="xl"
      aria-hidden="true"
      className="grid flex-none place-items-center"
      style={{ width: px, height: px }}
    >
      <PlaceholderIcon icon={icon} className="text-cream" />
    </Surface>
  );
}
