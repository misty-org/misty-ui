// Adapted from Orca right-sidebar/file-explorer/content-search/file-search-include-pattern.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
export type WorkspaceSearchSeed = { query: string } | { include: string };

const literalMeta = new Set([
  "\\",
  "*",
  "?",
  "[",
  "]",
  "{",
  "}",
  "!",
  ",",
  "#",
]);

function escapeSearchGlobLiteralSegment(segment: string): string {
  let escaped = "";
  for (const ch of segment) escaped += literalMeta.has(ch) ? "\\" + ch : ch;
  return escaped;
}

// Paths arrive from this checkout's explorer. A slash anchors the glob at its
// root. Preserve literal glob characters, commas and leading whitespace.
export function folderRelativePathToIncludeGlob(path: string): string {
  if (!path) return "";
  const escaped = path.split("/").map(escapeSearchGlobLiteralSegment).join("/");
  return escaped.replace(/^\s/, "\\$&") + "/**";
}
