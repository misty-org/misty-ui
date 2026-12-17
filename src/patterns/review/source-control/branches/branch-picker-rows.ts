// Adapted from Orca branch-picker-rows.ts. MIT, see NOTICE.
import {
  isBranchNameValid,
  type BranchSwitchTarget,
} from "./branch-switch-target";
type RuntimeRepoSearchRefs = {
  refDetails: { refName: string; localBranchName: string }[];
};
export const LOCAL_BRANCH_WINDOW = 50;
export const BRANCH_PICKER_ROW_LIMIT = 100;

export interface BranchPickerRow {
  label: string;
  current?: boolean;
  occupied?: boolean;
  target: BranchSwitchTarget;
}
export function branchPickerRows(
  localRows: BranchPickerRow[],
  localNames: Set<string>,
  remote: RuntimeRepoSearchRefs | null,
  query: string,
): BranchPickerRow[] {
  const name = query.trim();
  const normalized = name.toLowerCase();
  const current: BranchPickerRow[] = [];
  const exact: BranchPickerRow[] = [];
  const prefix: BranchPickerRow[] = [];
  const rest: BranchPickerRow[] = [];
  for (const row of localRows) {
    const label = row.label.toLowerCase();
    if (row.current) {
      current.push(row);
    } else if (row.label === name) {
      exact.push(row);
    } else if (label.startsWith(normalized)) {
      prefix.push(row);
    } else if (label.includes(normalized)) {
      rest.push(row);
    }
  }
  const rows = [...current, ...exact, ...prefix, ...rest].slice(
    0,
    LOCAL_BRANCH_WINDOW,
  );
  const remoteRows = remote?.refDetails ?? [];
  const canCreate =
    isBranchNameValid(name) &&
    !localNames.has(name) &&
    !remoteRows.some(
      (ref) => ref.localBranchName === name || ref.refName === name,
    );
  for (const ref of remoteRows) {
    if (
      ref.refName.startsWith("refs/heads/") ||
      localNames.has(ref.localBranchName)
    ) {
      continue;
    }
    if (
      !ref.refName
        .slice("refs/remotes/".length)
        .toLowerCase()
        .includes(normalized)
    )
      continue;
    if (rows.length >= BRANCH_PICKER_ROW_LIMIT - Number(canCreate)) {
      break;
    }
    rows.push({
      target: {
        kind: "remote",
        name: ref.refName.replace(/^refs\/remotes\//, ""),
      },
      label: ref.refName.replace(/^refs\/remotes\//, ""),
    });
  }
  if (canCreate) {
    rows.push({ target: { kind: "new", name }, label: name });
  }
  return rows;
}
