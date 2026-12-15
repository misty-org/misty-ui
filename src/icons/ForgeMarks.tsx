import { GitBranch } from "lucide-react";
import { cn } from "../class_names";

export type ForgeKind = "github" | "gitlab" | "git";

/**
 * Compact monochrome forge emblem (GitHub octocat, GitLab mark, or generic git branch) sized for
 * repository list headers and breadcrumbs.
 */
export function ForgeMark({
  kind = "github",
  className,
}: {
  kind?: ForgeKind;
  className?: string;
}) {
  if (kind === "github") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        data-slot="forge-mark"
        data-forge="github"
        className={cn("size-4 shrink-0 fill-current", className)}
      >
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
      </svg>
    );
  }
  if (kind === "gitlab") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        data-slot="forge-mark"
        data-forge="gitlab"
        className={cn("size-4 shrink-0 fill-current", className)}
      >
        <path d="m15.6 9.3-.9-2.8L13 .9c-.1-.3-.5-.3-.6 0l-1.7 5.6H5.3L3.6.9c-.1-.3-.5-.3-.6 0L1.3 6.5.4 9.3c-.1.3 0 .6.2.8L8 15.4l7.4-5.3c.2-.2.3-.5.2-.8Z" />
      </svg>
    );
  }
  return <GitBranch aria-hidden="true" data-slot="forge-mark" className={cn("size-4 shrink-0", className)} />;
}
