// Orca shared/git/refs/branch-ref-label.ts and repo/CreateFromPicker.
// MIT, Copyright (c) 2026 Lovecast Inc.
import type { GitBranchCatalog } from "../../patterns/review/GitBranchPicker";

export function branchRefLabel(ref: string): string {
  return ref.replace(/^refs\/(heads|remotes)\//, "");
}

export function branchRefLabels(
  refs: readonly string[],
): ReadonlyMap<string, string> {
  const identities = new Map<string, Set<string>>();
  for (const ref of refs) {
    if (!/^refs\/(heads|remotes)\//.test(ref)) {
      continue;
    }
    const label = branchRefLabel(ref);
    const existing = identities.get(label) ?? new Set<string>();
    existing.add(ref);
    identities.set(label, existing);
  }
  return new Map(
    refs.map((ref) => {
      const label = branchRefLabel(ref);
      // A short label starting with refs/ can equal another row's full ref.
      if (label.startsWith("refs/") || (identities.get(label)?.size ?? 0) > 1) {
        return [ref, ref];
      }
      return [ref, label];
    }),
  );
}

export type ComposerRefMode = "base" | "existing";

export function createBranchOptions(
  catalog: GitBranchCatalog,
  mode: ComposerRefMode,
) {
  const options = new Map<string, GitBranchCatalog["branches"][number]>();
  for (const branch of catalog.branches) {
    if (mode === "existing" && branch.remote) continue;
    const ref = (branch.remote ? "refs/remotes/" : "refs/heads/") + branch.name;
    options.set(ref, branch);
  }
  const merged = Array.from(options.keys());
  const labels = branchRefLabels(merged);
  merged.sort((left, right) =>
    (labels.get(left) ?? left).localeCompare(labels.get(right) ?? right),
  );
  return merged.map((ref) => {
    const item = options.get(ref)!;
    const current = !item.remote && item.name === catalog.current;
    return {
      ref,
      label: labels.get(ref) ?? ref,
      value: mode === "base" ? ref : item.name,
      occupied: mode === "existing" && (current || item.occupied),
      detail: current
        ? "Current checkout"
        : item.remote
          ? "Remote"
          : item.occupied
            ? "In another worktree"
            : "Local",
    };
  });
}
