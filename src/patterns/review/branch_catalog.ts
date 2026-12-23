import {
  branchPickerRows,
  type BranchPickerRow,
} from "./source-control/branches/branch-picker-rows";
import type { BranchSwitchTarget } from "./source-control/branches/branch-switch-target";

/** A checkout's own branches and the remote ones that were fetched. */
export interface GitBranchCatalog {
  current: string | null;
  /** Full remote-tracking ref of the current local branch, when configured. */
  upstream?: string | null;
  head: string;
  branches: {
    name: string;
    localName: string;
    remote: boolean;
    occupied: boolean;
    oid: string;
    committedAt?: number | null;
  }[];
}
export type GitBranchChange = BranchSwitchTarget & {
  current: string | null;
  head: string;
  targetOid?: string;
};

/** A checkout's branches sorted into what a search looks through. */
export function branchIndex(catalog: GitBranchCatalog | undefined) {
  const local: BranchPickerRow[] = [];
  const names = new Set<string>();
  const refDetails: { refName: string; localBranchName: string }[] = [];
  for (const item of catalog?.branches ?? []) {
    if (item.remote) {
      refDetails.push({
        refName: "refs/remotes/" + item.name,
        localBranchName: item.localName,
      });
    } else {
      names.add(item.name);
      const row: BranchPickerRow = {
        label: item.name,
        target: { kind: "local", name: item.name },
        current: item.name === catalog?.current,
        occupied: item.occupied,
      };
      if (row.current) local.unshift(row);
      else local.push(row);
    }
  }
  return { local, names, refDetails };
}

/** What a search finds, with a row that creates the branch when it is new. */
export const branchRows = (
  { local, names, refDetails }: ReturnType<typeof branchIndex>,
  query: string,
): BranchPickerRow[] => branchPickerRows(local, names, { refDetails }, query);

/** What a branch's row says. */
export const branchRowText = (row: BranchPickerRow) => ({
  label:
    row.target.kind === "new" ? "Create and switch to " + row.label : row.label,
  description: row.occupied
    ? "In another worktree"
    : row.target.kind === "remote"
      ? "Track remote branch"
      : row.current
        ? "Current branch"
        : undefined,
});

/** The switch a row stands for, with what was seen so the computer can refuse when that has changed. */
export function branchChange(
  catalog: GitBranchCatalog,
  row: BranchPickerRow,
): GitBranchChange | undefined {
  if (row.occupied || row.current) return undefined;
  const { kind, name } = row.target;
  const found = catalog.branches.find(
    (item) => item.name === name && item.remote === (kind === "remote"),
  );
  if (kind !== "new" && !found) return undefined;
  return {
    ...row.target,
    current: catalog.current,
    head: catalog.head,
    targetOid: kind === "new" ? undefined : found?.oid,
  };
}
