// Adapted from Orca plugin-icon-themes.ts, MIT, see NOTICE.
import { useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "../../class_names";
import { sanitizePluginIconSvg } from "./plugin-icon-svg";
import {
  getPluginFileTypeIconIndex,
  getPluginFolderIconIndex,
  type ActivePluginIconTheme,
} from "./plugin_file_icons";

export type PluginIconThemeRegistration = ActivePluginIconTheme & {
  svgs: string[];
};
/** Attribute that selects an icon's one shared CSS rule; rows carry only the index. */
const PLUGIN_ICON_ATTRIBUTE = "data-misty-file-icon";
const STYLE_ELEMENT_ID = "misty-plugin-icon-theme";
let registeredUrls: string[] = [];

function clearRegisteredIcons(): void {
  document.getElementById(STYLE_ELEMENT_ID)?.remove();
  for (const url of registeredUrls) {
    URL.revokeObjectURL(url);
  }
  registeredUrls = [];
}

// Why one stylesheet: each SVG becomes one blob URL and one rule, so a long file tree does
// not repeat image data per row. Unusable SVGs get no rule and fall back to built-in icons.
function registerIcons(
  theme: PluginIconThemeRegistration,
): ActivePluginIconTheme {
  clearRegisteredIcons();
  const usable = new Set<number>();
  const rules = theme.svgs.flatMap((source, index) => {
    let icon;
    try {
      icon = sanitizePluginIconSvg(source);
    } catch {
      return [];
    }
    if (!icon) {
      return [];
    }
    const url = URL.createObjectURL(
      new Blob([icon.svg], { type: "image/svg+xml" }),
    );
    registeredUrls.push(url);
    usable.add(index);
    const image = `url("${url}") center / contain no-repeat`;
    return [
      icon.monochrome
        ? `[${PLUGIN_ICON_ATTRIBUTE}="${index}"]{display:inline-block;background-color:currentColor;-webkit-mask:${image};mask:${image}}`
        : `[${PLUGIN_ICON_ATTRIBUTE}="${index}"]{display:inline-block;background:${image}}`,
    ];
  });
  const style = document.createElement("style");
  style.id = STYLE_ELEMENT_ID;
  style.textContent = rules.join("\n");
  document.head.append(style);
  const keep = (entries: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(entries).filter(([, index]) => usable.has(index)),
    );
  return {
    icons: keep(theme.icons),
    fileNames: keep(theme.fileNames),
    fileExtensions: keep(theme.fileExtensions),
    folderNames: keep(theme.folderNames),
    folderNamesExpanded: keep(theme.folderNamesExpanded),
  };
}

let active: ActivePluginIconTheme | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const snapshot = () => active;
function update(next: ActivePluginIconTheme | null) {
  active = next;
  listeners.forEach((listener) => listener());
}

/** Registers only the selected theme and revokes each URL on a profile or Space change. */
export function usePluginFileIcons(
  selection: PluginIconThemeRegistration | undefined,
) {
  useLayoutEffect(() => {
    if (!selection || !URL.createObjectURL) return;
    const current = registerIcons(selection);
    update(current);
    return () => {
      if (active !== current) return;
      clearRegisteredIcons();
      update(null);
    };
  }, [selection]);
}

export interface PluginFileIconProps {
  name: string;
  kind?: "file" | "folder";
  open?: boolean;
  className?: string;
  children: ReactNode;
}

/** Keeps Misty's original file glyph when there is no matching usable plugin icon. */
export function PluginFileIcon({
  name,
  kind,
  open,
  className,
  children,
}: PluginFileIconProps) {
  const theme = useSyncExternalStore(subscribe, snapshot, () => null);
  const index =
    kind === "folder"
      ? getPluginFolderIconIndex(theme, name, !!open)
      : getPluginFileTypeIconIndex(theme, name);
  if (index === null) return <>{children}</>;
  return (
    <span
      aria-hidden="true"
      data-misty-file-icon={index}
      className={cn("size-4 shrink-0", className)}
    />
  );
}
