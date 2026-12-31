// Marks, images and their fallback initials must fit the same box as the
// surrounding Lucide icons. Values are resolved by the host's density sheet.
export const glyphSize = {
  standard: "var(--ui-icon, 1rem)",
  compact: "var(--ui-icon-compact, 0.875rem)",
  detail: "var(--ui-icon-detail, 0.75rem)",
  leading: "var(--ui-icon-leading, 1.125rem)",
} as const;

// Center larger identity faces without widening the label's leading column.
export const glyphSlotClass =
  "grid size-[var(--ui-icon,1rem)] flex-none place-content-center place-items-center";
