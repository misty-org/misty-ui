import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Surface } from "../display/Surface";
import { PlaceholderIcon } from "./PlaceholderIcon";
import { logoArtworkSize, LogoInitial, LogoPlate } from "./LogoFallbacks";
import { glyphSize } from "./glyph_size";
import type { MarkRender } from "./Mark";

/** Small logos follow their control. Store artwork retains its own aspect and scale. */
export type AppLogoSize =
  "glyph" | "tab" | "row" | "index" | "launcher" | "card" | "item" | "tile" | "sheet" | "hero";
const logoSize: Record<AppLogoSize, string | number> = {
  glyph: glyphSize.standard,
  tab: glyphSize.standard,
  row: glyphSize.leading,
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
  size?: AppLogoSize | number;
  render?: MarkRender;
  crop?: number;
}) {
  const [failed, setFailed] = useState<string>();
  const slot = typeof size === "number" ? size : logoSize[size];
  if (!src || failed === src) return <LogoInitial name={name} size={slot} />;
  const px = logoArtworkSize(slot, render === "plate-light" || render === "plate-dark");
  const cut = Math.min(0.4, Math.max(0, crop));
  const side = typeof px === "number" ? px + "px" : px;
  const drawn = cut ? `calc(${side} / ${1 - cut * 2})` : side;
  const image = (
    <img
      src={src}
      alt=""
      data-app-logo-image={name}
      draggable={false}
      onError={() => setFailed(src)}
      style={
        render === "theme"
          ? { display: "none" }
          : {
              display: "block",
              flexShrink: 0,
              maxWidth: "none",
              objectFit: "contain",
              width: drawn,
              height: drawn,
              margin: cut ? `calc((${side} - ${drawn}) / 2)` : undefined,
            }
      }
    />
  );
  if (render === "theme") {
    const mask = `url("${src}") center / ${drawn} ${drawn} no-repeat`;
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
      style={{
        display: "block",
        flexShrink: 0,
        width: px,
        height: px,
        overflow: "hidden",
        borderRadius: "var(--radius-sm)",
      }}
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
  icon: Icon,
  size = "launcher",
}: {
  icon: LucideIcon;
  size?: AppLogoSize;
}) {
  const px = logoSize[size];
  return (
    <Surface
      tone="faint"
      radius="xl"
      aria-hidden="true"
      className="grid flex-none place-items-center"
      style={{ width: px, height: px }}
    >
      {typeof px === "string" ? (
        <Icon aria-hidden="true" className="size-full text-cream" />
      ) : (
        <PlaceholderIcon icon={Icon} className="text-cream" />
      )}
    </Surface>
  );
}
