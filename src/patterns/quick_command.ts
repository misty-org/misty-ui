// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE. Revision 298e0587.
export type TerminalQuickCommand = Readonly<{
  id: string;
  label: string;
  command: string;
}>;
export const MAX_QUICK_COMMAND_LABEL_LENGTH = 80;
export const MAX_QUICK_COMMAND_TERMINAL_TEXT_LENGTH = 4000;
export function invalidQuickCommandText(value: string) {
  return /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(
    value,
  );
}
export function quickCommandIssue(
  row: Pick<TerminalQuickCommand, "label" | "command">,
) {
  if (
    invalidQuickCommandText(row.command) ||
    invalidQuickCommandText(row.label)
  )
    return "Use a single line without control or hidden characters.";
  if (!row.label.trim() || !row.command.trim())
    return "Enter a name and a command.";
  if (row.label.length > MAX_QUICK_COMMAND_LABEL_LENGTH)
    return "Keep the name to 80 characters or fewer.";
  if (row.command.length > MAX_QUICK_COMMAND_TERMINAL_TEXT_LENGTH)
    return "Keep the command to 4,000 characters or fewer.";
  return "";
}
