// From Orca file-type-icons.ts, MIT, see NOTICE.
export type ActivePluginIconTheme = Record<
  | "icons"
  | "fileNames"
  | "fileExtensions"
  | "folderNames"
  | "folderNamesExpanded",
  Record<string, number>
>;

function getFilename(filePath: string | undefined | null): string {
  if (!filePath) {
    return "";
  }
  const lastSlash = Math.max(
    filePath.lastIndexOf("/"),
    filePath.lastIndexOf("\\"),
  );
  return lastSlash >= 0 ? filePath.slice(lastSlash + 1) : filePath;
}

function ownIconIndex(
  entries: Partial<Record<string, number>>,
  key: string,
): number | null {
  if (!Object.hasOwn(entries, key)) {
    return null;
  }
  const index = entries[key];
  return Number.isInteger(index) && index !== undefined && index >= 0
    ? index
    : null;
}

// Longest dotted suffix first, so a theme's `d.ts` wins over `ts` and `gz` still matches `a.tar.gz`.
function ownExtensionIconIndex(
  entries: Partial<Record<string, number>>,
  filename: string,
): number | null {
  const parts = filename.split(".");
  for (let start = 1; start < parts.length; start += 1) {
    const index = ownIconIndex(entries, parts.slice(start).join("."));
    if (index !== null) {
      return index;
    }
  }
  return null;
}

/** The active plugin icon theme's icon index for a path: exact name, then extension, then
 *  its file icon. */
export function getPluginFileTypeIconIndex(
  theme: ActivePluginIconTheme | null,
  filePath: string | undefined | null,
): number | null {
  const filename = getFilename(filePath).toLowerCase();
  if (!theme || !filename) {
    return null;
  }
  return (
    ownIconIndex(theme.fileNames, filename) ??
    ownExtensionIconIndex(theme.fileExtensions, filename) ??
    ownIconIndex(theme.icons, "file")
  );
}

/** The active plugin icon theme's icon index for a folder path's last segment. Open folders try
 *  the expanded name icon, the generic open icon, then fall back like closed ones: the name
 *  icon, then the generic folder icon. */
export function getPluginFolderIconIndex(
  theme: ActivePluginIconTheme | null,
  folderPath: string | undefined,
  open: boolean,
): number | null {
  if (!theme) {
    return null;
  }
  const name = getFilename(folderPath).toLowerCase();
  const named = (entries: Partial<Record<string, number>>) =>
    name ? ownIconIndex(entries, name) : null;
  return (
    (open
      ? (named(theme.folderNamesExpanded) ??
        ownIconIndex(theme.icons, "folder-open"))
      : null) ??
    named(theme.folderNames) ??
    ownIconIndex(theme.icons, "folder")
  );
}
