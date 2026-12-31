export type WorkingTreeEntry = {
  path: string;
  status?: string;
  added?: number;
  removed?: number;
};

/** Where a changed file stands. `base` is everything a branch changes. */
export type WorkingTreeArea = "staged" | "unstaged" | "untracked" | "conflicts" | "base";
export const workingTreeHeadings = {
  conflicts: "Conflicts",
  staged: "Staged",
  unstaged: "Changes",
  untracked: "Untracked",
  base: "Files",
};

/** The letter Git marks a file with, and its color. */
export function entryMark(status?: string) {
  const code = status?.trim().toUpperCase().slice(0, 1);
  const tone: "green" | "red" | "blue" | "amber" =
    code === "A" || code === "U" || code === "?"
      ? "green"
      : code === "D"
        ? "red"
        : code === "R" || code === "C"
          ? "blue"
          : "amber";
  return { code, tone };
}
