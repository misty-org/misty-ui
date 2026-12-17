// Ported from Orca terminal-quick-command-search.ts and terminal-quick-commands.ts.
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
type RankedCommand = {
  command: TerminalQuickCommand;
  score: number;
  index: number;
};

const NO_MATCH = Number.POSITIVE_INFINITY;
export const TERMINAL_QUICK_COMMAND_SEARCH_QUERY_MAX_BYTES = 2 * 1024;

export function isTerminalQuickCommandSearchQueryTooLarge(
  query: string,
  maxBytes = TERMINAL_QUICK_COMMAND_SEARCH_QUERY_MAX_BYTES,
): boolean {
  return (
    query.length > maxBytes || new TextEncoder().encode(query).length > maxBytes
  );
}

export function searchTerminalQuickCommands(
  commands: readonly TerminalQuickCommand[],
  rawQuery: string,
): TerminalQuickCommand[] {
  if (isTerminalQuickCommandSearchQueryTooLarge(rawQuery)) {
    return [];
  }

  const query = normalizeSearchText(rawQuery);
  if (!query) {
    return [...commands];
  }

  const matches: RankedCommand[] = [];
  commands.forEach((command, index) => {
    const score = scoreQuickCommand(command, query);
    if (score !== NO_MATCH) {
      matches.push({ command, score, index });
    }
  });

  matches.sort((a, b) => a.score - b.score || a.index - b.index);
  return matches.map((match) => match.command);
}

export function getTerminalQuickCommandPickerValue({
  preferredCommandId,
  filteredCommands,
  rawQuery,
}: {
  preferredCommandId: string | null;
  filteredCommands: readonly TerminalQuickCommand[];
  rawQuery: string;
}): string {
  if (isTerminalQuickCommandSearchQueryTooLarge(rawQuery)) {
    return "";
  }

  const query = normalizeSearchText(rawQuery);
  if (!query) {
    if (
      preferredCommandId &&
      filteredCommands.some((command) => command.id === preferredCommandId)
    ) {
      return preferredCommandId;
    }
    return filteredCommands[0]?.id ?? "";
  }
  return filteredCommands[0]?.id ?? "";
}

function scoreQuickCommand(
  command: TerminalQuickCommand,
  query: string,
): number {
  let score = scoreCandidate(query, command.label, 0);
  // A field cannot improve a score already at or below its base score.
  if (score > 400) {
    score = Math.min(
      score,
      scoreNormalizedCandidate(query, normalizedCommandBody(command), 400),
    );
  }
  return score;
}

// Why: prompt bodies can total megabytes; normalize each saved command once, not per keystroke.
const normalizedBodies = new WeakMap<TerminalQuickCommand, string>();

function normalizedCommandBody(command: TerminalQuickCommand): string {
  let normalized = normalizedBodies.get(command);
  if (normalized === undefined) {
    normalized = normalizeSearchText(command.command);
    normalizedBodies.set(command, normalized);
  }
  return normalized;
}

function scoreCandidate(
  query: string,
  rawCandidate: string,
  baseScore: number,
): number {
  return scoreNormalizedCandidate(
    query,
    normalizeSearchText(rawCandidate),
    baseScore,
  );
}

function scoreNormalizedCandidate(
  query: string,
  candidate: string,
  baseScore: number,
): number {
  if (!candidate) {
    return NO_MATCH;
  }
  if (candidate === query) {
    return baseScore;
  }
  if (candidate.startsWith(query)) {
    return baseScore + 50;
  }
  const wordIndex = candidate.indexOf(` ${query}`);
  if (wordIndex !== -1) {
    return baseScore + 100 + wordIndex;
  }
  const index = candidate.indexOf(query);
  if (index !== -1) {
    return baseScore + 200 + index;
  }
  return NO_MATCH;
}

function normalizeSearchText(value: string): string {
  let normalized = "";
  let pendingWhitespace = false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (isTerminalQuickCommandSearchWhitespace(code)) {
      pendingWhitespace = normalized.length > 0;
      continue;
    }
    if (pendingWhitespace) {
      normalized += " ";
      pendingWhitespace = false;
    }
    normalized += value.charAt(index).toLowerCase();
  }
  return normalized;
}

function isTerminalQuickCommandSearchWhitespace(code: number): boolean {
  return (
    code === 32 ||
    (code >= 9 && code <= 13) ||
    code === 160 ||
    code === 5760 ||
    (code >= 8192 && code <= 8202) ||
    code === 8232 ||
    code === 8233 ||
    code === 8239 ||
    code === 8287 ||
    code === 12288 ||
    code === 65279
  );
}
