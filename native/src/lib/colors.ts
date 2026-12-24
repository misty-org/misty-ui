/** A color by its hue in degrees, and how strong and how bright it is, from 0 to 1. */
export type Hsv = { hue: number; strength: number; brightness: number };

const byte = (part: number) => Math.round(part * 255).toString(16).padStart(2, "0");

/** As `#rrggbb`. */
export function hexOf({ hue, strength, brightness }: Hsv): string {
  const part = (at: number) => {
    const k = (at + hue / 60) % 6;
    return brightness - brightness * strength * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${byte(part(5))}${byte(part(3))}${byte(part(1))}`;
}

/** From `#rrggbb`. Nothing when it isn't one. */
export function hsvOf(hex: string): Hsv | undefined {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return undefined;
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const most = Math.max(red, green, blue);
  const spread = most - Math.min(red, green, blue);
  const turn = !spread ? 0 : most === red ? ((green - blue) / spread) % 6 : most === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
  return { hue: (turn * 60 + 360) % 360, strength: most ? spread / most : 0, brightness: most };
}
