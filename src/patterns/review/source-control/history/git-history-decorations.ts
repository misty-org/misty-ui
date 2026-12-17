// From Orca git-history-log-parser.ts. MIT, see NOTICE.
import type { GitHistoryItemRef } from "./git-history-types";
export function parseGitDecorationRefs(
  raw: string,
  revision: string,
  separator: string,
): GitHistoryItemRef[] {
  if (!raw.trim()) {
    return [];
  }

  const refs: GitHistoryItemRef[] = [];
  // Why passed in: a lone decoration carries no separator, so sniffing `raw` split `feat,one`.
  const parts = raw.split(separator);

  for (const part of parts) {
    const ref = part.trim();
    if (
      !ref ||
      ref === "HEAD" ||
      /^refs\/remotes\/[^/]+\/HEAD(?:\s|$)/.test(ref)
    ) {
      continue;
    }

    if (ref.startsWith("HEAD -> refs/heads/")) {
      refs.push({
        id: ref.slice("HEAD -> ".length),
        name: ref.slice("HEAD -> refs/heads/".length),
        revision,
        category: "branches",
      });
      continue;
    }

    if (ref.startsWith("refs/heads/")) {
      refs.push({
        id: ref,
        name: ref.slice("refs/heads/".length),
        revision,
        category: "branches",
      });
      continue;
    }

    if (ref.startsWith("refs/remotes/")) {
      refs.push({
        id: ref,
        name: ref.slice("refs/remotes/".length),
        revision,
        category: "remote branches",
      });
      continue;
    }

    if (ref.startsWith("tag: refs/tags/")) {
      refs.push({
        id: ref.slice("tag: ".length),
        name: ref.slice("tag: refs/tags/".length),
        revision,
        category: "tags",
      });
    }
  }

  return refs.sort(compareGitHistoryItemRefsByCategory);
}

export function compareGitHistoryItemRefsByCategory(
  ref1: GitHistoryItemRef,
  ref2: GitHistoryItemRef,
): number {
  const order = (ref: GitHistoryItemRef): number => {
    if (ref.id.startsWith("refs/heads/")) {
      return 1;
    }
    if (ref.id.startsWith("refs/remotes/")) {
      return 2;
    }
    if (ref.id.startsWith("refs/tags/")) {
      return 3;
    }
    return 99;
  };

  const categoryOrder = order(ref1) - order(ref2);
  return categoryOrder || ref1.name.localeCompare(ref2.name);
}
