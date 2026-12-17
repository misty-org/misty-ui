// Adapted from Orca's source-control/panel/{header-toolbar,branch-context-row,
// file-filter-controls,header-review-actions,header-overflow-menu}. MIT, see NOTICE.
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  CircleDot,
  CloudUpload,
  ExternalLink,
  Filter,
  GitPullRequest,
  History,
  ListTree,
  RefreshCw,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Badge } from "../../display/Badge";
import { ActionBar, type ActionBarItem } from "../../layout/ActionBar";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";

const scopes = {
  all: "Working tree",
  staged: "Staged",
  unstaged: "Unstaged",
  base: "Against base",
};
type Scope = keyof typeof scopes;

export interface WorkingTreeToolbarProps {
  branch: ReactNode;
  ahead?: number;
  behind?: number;
  busy: boolean;
  scope: Scope;
  query: string;
  tree: boolean;
  onScope(scope: Scope): void;
  onQuery(query: string): void;
  onTree(tree: boolean): void;
  onHistory?(): void;
  onPullRequests?(): void;
  onIssues?(): void;
  onPull(): void;
  onPush(): void;
  onPublish?(): void;
  onWeb?(): void;
  onRefresh(): void;
}

function tool(
  id: string,
  label: string,
  Icon: LucideIcon,
  priority: number,
  onSelect: () => void,
  disabled = false,
): ActionBarItem {
  return {
    id,
    label,
    icon: Icon,
    priority,
    onSelect,
    disabled,
    render: () => (
      <IconButton label={label} onClick={onSelect} disabled={disabled}>
        <Icon />
      </IconButton>
    ),
  };
}

/** Keep branch identity readable while actions collapse into the shared overflow menu. */
export function WorkingTreeToolbar(props: WorkingTreeToolbarProps) {
  const {
    branch,
    ahead,
    behind,
    busy,
    scope,
    query,
    tree,
    onScope,
    onTree,
    onQuery,
    onHistory,
    onPullRequests,
    onIssues,
    onPull,
    onPush,
    onPublish,
    onWeb,
    onRefresh,
  } = props;
  const actions: ActionBarItem[] = [];
  if (onHistory)
    actions.push(tool("history", "Commit history", History, 7, onHistory));
  if (onPullRequests)
    actions.push(
      tool("pull-requests", "Pull requests", GitPullRequest, 6, onPullRequests),
    );
  if (onIssues) actions.push(tool("issues", "Issues", CircleDot, 2, onIssues));
  actions.push(
    tool("pull", "Pull", ArrowDownToLine, 4, onPull, busy),
    tool("push", "Push", Upload, 3, onPush, busy),
  );
  if (onPublish)
    actions.push(
      tool("publish", "Publish repository", CloudUpload, 8, onPublish, busy),
    );
  if (onWeb)
    actions.push(
      tool("web", "Open repository in browser", ExternalLink, 1, onWeb),
    );
  actions.push(tool("refresh", "Refresh diffs", RefreshCw, 5, onRefresh));
  return (
    <div className="@container/changes flex shrink-0 flex-col gap-1.5 border-b p-3">
      <div className="flex min-w-0 flex-col gap-1 @min-[25rem]/changes:flex-row @min-[25rem]/changes:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {branch}
          {ahead ? (
            <Badge
              tone="green"
              className="shrink-0 tabular-nums"
            >{`↑${ahead}`}</Badge>
          ) : null}
          {behind ? (
            <Badge
              tone="amber"
              className="shrink-0 tabular-nums"
            >{`↓${behind}`}</Badge>
          ) : null}
        </div>
        <ActionBar
          label="Repository actions"
          width="content"
          items={actions}
          className="@min-[25rem]/changes:max-w-[55%]"
        />
      </div>
      <div className="flex min-w-0 items-center gap-1.5">
        <SearchField
          framed
          containerClassName="min-w-0 flex-1"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onClear={() => onQuery("")}
          placeholder="Filter files"
          aria-label="Filter files"
        />
        <IconButton
          label="Show file tree"
          variant={tree ? "secondary" : "quiet"}
          aria-pressed={tree}
          onClick={() => onTree(!tree)}
        >
          <ListTree />
        </IconButton>
        <DropdownMenu>
          <MenuTrigger
            iconOnly
            icon={Filter}
            label={scopes[scope]}
            variant={scope === "all" ? "quiet" : "secondary"}
          />
          <DropdownMenuContent align="end">
            <MenuRadioGroup
              value={scope}
              onValueChange={(value) => onScope(value as Scope)}
            >
              {Object.entries(scopes).map(([value, label]) => (
                <MenuRadioItem key={value} value={value} label={label} />
              ))}
            </MenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
