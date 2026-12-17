// Adapted from Orca PluginCardArt.tsx. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export type PluginArtPalette = {
  foreground: string;
  background: string;
  surface: string;
  accent: string;
};
function paintablePalette(palette: PluginArtPalette) {
  const paint = (value: string) =>
    /^#[a-f0-9]{6}$/i.test(value) ? value : "currentColor";
  return {
    foreground: paint(palette.foreground),
    background: paint(palette.background),
    surface: paint(palette.surface),
    accent: paint(palette.accent),
  };
}
export function ThemeArt({
  palettes,
}: {
  palettes: readonly PluginArtPalette[];
}): React.JSX.Element {
  return (
    <span aria-hidden className="absolute inset-0 flex">
      {(["first", "second"] as const)
        .flatMap((slot, index) => {
          const palette = palettes[index];
          return palette ? [{ slot, palette: paintablePalette(palette) }] : [];
        })
        .map(({ slot, palette }) => (
          // Why inline colour: these are the plugin's own theme values, painted as its picture.
          <span
            key={slot}
            className="relative flex-1 overflow-hidden"
            style={{ background: palette.background }}
          >
            <span
              className="absolute inset-x-[14%] top-[18%] bottom-[18%] rounded-md p-[8%]"
              style={{ background: palette.surface }}
            >
              {[0.7, 0.45, 0.6, 0.35].map((width, line) => (
                <span
                  key={line}
                  className="block mb-[9%] h-1.5 rounded-full"
                  style={{
                    width: `${width * 100}%`,
                    marginLeft: line % 2 ? "14%" : 0,
                    background:
                      line === 1 ? palette.accent : palette.foreground,
                    opacity: line === 1 ? 1 : 0.55,
                  }}
                />
              ))}
            </span>
          </span>
        ))}
    </span>
  );
}
