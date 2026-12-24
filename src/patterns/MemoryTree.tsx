import { ArrowRight, FileText, Folder, Lock, User, Users } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { BackButton } from "../controls/BackButton";
import { IconButton } from "../controls/IconButton";
import { OptionSelect } from "../controls/OptionSelect";
import { SearchField } from "../controls/SearchField";
import { Badge } from "../display/Badge";
import { ListRow } from "../display/ListRow";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { TreeRow } from "../display/TreeRow";
import { EmptyState } from "../feedback/StateView";
import { PathLine, type PathLineSegment } from "../layout/PathLine";
import { Tooltip } from "../overlays/Tooltip";
import {
  countDirectChildren,
  findMemoryNode,
  getMemoryNodePath,
  hasOutsideProvenance,
  isMemoryContainer,
  searchMemoryNodes,
  type MemoryNodeKind,
  type MemoryProvenance,
  type MemorySearchHit,
  type MemoryTreeNode,
  type MemoryTreeSpace,
  type MemoryVisibility,
} from "./memory_tree_model";

export {
  countDirectChildren,
  findMemoryNode,
  getMemoryNodePath,
  hasOutsideProvenance,
  isMemoryContainer,
  searchMemoryNodes,
  type MemoryNodeKind,
  type MemoryProvenance,
  type MemorySearchHit,
  type MemoryTreeNode,
  type MemoryTreeSpace,
  type MemoryVisibility,
};

export interface MemoryTreeProps {
  /** Root node for the active Space (e.g. Space -> You / Teammates -> nested folders -> files). */
  root: MemoryTreeNode;
  /** Optional custom root switcher control (e.g. Space dropdown trigger). */
  rootSwitcher?: React.ReactNode;
  /** Convenience Space list when a built-in OptionSelect root switcher is desired. */
  spaces?: readonly MemoryTreeSpace[];
  /** Active Space id paired with `spaces`. */
  activeSpaceId?: string;
  /** Called when the person switches Spaces in the built-in switcher. */
  onSpaceChange?: (spaceId: string) => void;
  /** Controlled zoomed node id; omit to manage zoom state internally starting at `root.id`. */
  zoomedNodeId?: string | null;
  /** Called whenever the person zooms into or backs out of a node. */
  onZoomChange?: (nodeId: string) => void;
  /** Currently selected node id (typically a memory file). */
  selectedId?: string | null;
  /** Called when a file or node is selected. */
  onSelect?: (node: MemoryTreeNode) => void;
  /** Node id highlighted from a search jump. */
  highlightedId?: string | null;
  /** Enables the built-in search jump field when true or when `onSearchChange` is passed. */
  searchable?: boolean;
  /** Controlled search query for jumping to nodes. */
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  /** Optional context/overflow menu items for each node row. */
  renderNodeMenu?: (node: MemoryTreeNode) => React.ReactNode;
  /** Optional empty state title when the zoomed folder has no items. */
  emptyTitle?: string;
  /** Accessible label for the tree container. */
  label?: string;
  className?: string;
}

function nodeIcon(node: MemoryTreeNode) {
  if (node.kind === "file") return <FileText aria-hidden="true" className="text-cream-muted" />;
  if (node.kind === "branch") {
    const lower = node.name.trim().toLowerCase();
    if (lower === "you") return <User aria-hidden="true" className="text-cream-muted" />;
    if (lower === "teammates") return <Users aria-hidden="true" className="text-cream-muted" />;
  }
  return <Folder aria-hidden="true" className="text-cream-muted" />;
}

function VisibilityIndicator({ visibility }: { visibility?: MemoryVisibility }) {
  if (!visibility) return null;
  if (visibility === "public") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1">
        <Tooltip content="Public in this Space">
          <span
            data-slot="memory-visibility"
            data-visibility="public"
            aria-label="Public"
            className="text-caption leading-none text-tone-green"
          >
            ●
          </span>
        </Tooltip>
        <Badge tone="green">Public</Badge>
      </span>
    );
  }
  return (
    <Tooltip content="Private to you">
      <span
        data-slot="memory-visibility"
        data-visibility="private"
        aria-label="Private"
        className="text-caption leading-none text-cream-muted"
      >
        ○
      </span>
    </Tooltip>
  );
}

/**
 * Zoomable hierarchical tree for the Memory page. Supports a Space root switcher, a breadcrumb
 * zoom trail to zoom into and back out of any branch or folder (arbitrary child counts),
 * public/private visibility indicators, read-only teammate markers, external provenance
 * ("From outside") badges, selected file state, and search-jump highlighting.
 *
 * ```tsx
 * <MemoryTree root={spaceRoot} spaces={spaces} activeSpaceId={spaceId}
 *   onSpaceChange={setSpaceId} selectedId={selectedId} onSelect={selectNode} />
 * ```
 */
export function MemoryTree({
  root,
  rootSwitcher,
  spaces,
  activeSpaceId,
  onSpaceChange,
  zoomedNodeId: controlledZoomId,
  onZoomChange,
  selectedId,
  onSelect,
  highlightedId: controlledHighlightedId,
  searchable = false,
  searchQuery: controlledQuery,
  onSearchChange,
  searchPlaceholder = "Jump to memory",
  renderNodeMenu,
  emptyTitle = "No memory items here",
  label = "Memory tree",
  className,
}: MemoryTreeProps) {
  const [localZoomId, setLocalZoomId] = React.useState<string>(root.id);
  const [localQuery, setLocalQuery] = React.useState("");
  const [localHighlightedId, setLocalHighlightedId] = React.useState<string | null>(null);
  const [expandedIds, setExpandedIds] = React.useState<ReadonlySet<string>>(() => {
    const initial = new Set<string>([root.id]);
    for (const child of root.children ?? []) {
      if (isMemoryContainer(child)) initial.add(child.id);
    }
    return initial;
  });

  // Reset uncontrolled zoom & default expanded branches when the root Space changes.
  React.useEffect(() => {
    setLocalZoomId(root.id);
    setExpandedIds(() => {
      const next = new Set<string>([root.id]);
      for (const child of root.children ?? []) {
        if (isMemoryContainer(child)) next.add(child.id);
      }
      return next;
    });
  }, [root.id]);

  const rawZoomId = controlledZoomId ?? localZoomId;
  const currentZoom = React.useMemo(
    () => findMemoryNode(root, rawZoomId) ?? root,
    [root, rawZoomId],
  );
  const trail = React.useMemo(
    () => getMemoryNodePath(root, currentZoom.id),
    [root, currentZoom.id],
  );

  const activeHighlightId = controlledHighlightedId ?? localHighlightedId;
  const query = controlledQuery ?? localQuery;
  const showSearch = searchable || onSearchChange !== undefined || controlledQuery !== undefined;

  // Automatically expand ancestors of highlighted or selected nodes so jumps are always visible.
  React.useEffect(() => {
    const focusId = activeHighlightId ?? selectedId;
    if (!focusId) return;
    const path = getMemoryNodePath(root, focusId);
    if (path.length <= 1) return;
    setExpandedIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const ancestor of path.slice(0, -1)) {
        if (!next.has(ancestor.id)) {
          next.add(ancestor.id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [activeHighlightId, selectedId, root]);

  const setZoom = (nodeId: string) => {
    if (controlledZoomId === undefined) setLocalZoomId(nodeId);
    onZoomChange?.(nodeId);
  };

  const handleQueryChange = (next: string) => {
    if (controlledQuery === undefined) setLocalQuery(next);
    onSearchChange?.(next);
  };

  const toggleExpand = (nodeId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const jumpToHit = (hit: MemorySearchHit) => {
    const parent = hit.path[hit.path.length - 2] ?? root;
    const zoomTarget = isMemoryContainer(hit.node) ? hit.node.id : parent.id;
    setZoom(zoomTarget);
    if (controlledHighlightedId === undefined) setLocalHighlightedId(hit.node.id);
    if (hit.node.kind === "file") onSelect?.(hit.node);
    handleQueryChange("");
  };

  const searchHits = React.useMemo(
    () => (showSearch && query.trim() ? searchMemoryNodes(root, query) : []),
    [showSearch, query, root],
  );

  const breadcrumbSegments: PathLineSegment[] = trail.map((node, index) => ({
    id: node.id,
    label: node.name,
    onSelect: index < trail.length - 1 ? () => setZoom(node.id) : undefined,
  }));

  const parentNode = trail.length > 1 ? (trail[trail.length - 2] ?? null) : null;

  const renderNodes = (
    nodes: readonly MemoryTreeNode[],
    depth: number,
    inheritedReadOnly: boolean,
  ): React.ReactNode =>
    nodes.map((node) => {
      const container = isMemoryContainer(node);
      const expanded = container && expandedIds.has(node.id);
      const readOnly = Boolean(node.readOnly || inheritedReadOnly);
      const outside = hasOutsideProvenance(node);
      const highlighted = activeHighlightId === node.id;
      const selected = selectedId === node.id;
      const childCount = countDirectChildren(node);

      const endContent = (
        <span className="flex shrink-0 items-center gap-1.5">
          {outside ? <Badge tone="amber">{node.provenanceLabel ?? "From outside"}</Badge> : null}
          {readOnly ? (
            <Badge variant="outline">
              <Lock aria-hidden="true" />
              Read-only
            </Badge>
          ) : null}
          <VisibilityIndicator visibility={node.visibility} />
          {container ? (
            <Text size="caption" tone="muted" className="tabular-nums">
              {childCount}
            </Text>
          ) : null}
          {container ? (
            <IconButton
              size="sm"
              variant="quiet"
              label={`Zoom into ${node.name}`}
              onClick={() => setZoom(node.id)}
            >
              <ArrowRight />
            </IconButton>
          ) : null}
        </span>
      );

      const row = (
        <TreeRow
          as="div"
          label={node.name}
          detail={node.detail}
          depth={depth}
          chevron={container}
          expanded={container ? expanded : undefined}
          icon={nodeIcon(node)}
          selected={selected}
          end={endContent}
          menu={renderNodeMenu?.(node)}
          onOpen={() => {
            if (container) {
              toggleExpand(node.id);
            }
            onSelect?.(node);
          }}
        />
      );

      return (
        <li
          key={node.id}
          role="treeitem"
          aria-expanded={container ? expanded : undefined}
          aria-selected={selected}
          data-node-id={node.id}
          data-highlighted={highlighted || undefined}
          className="list-none"
        >
          {highlighted ? (
            <Surface tone="well" edge="bright" radius="md" flash>
              {row}
            </Surface>
          ) : (
            row
          )}
          {container && expanded && node.children?.length ? (
            <ul role="group" className="m-0 grid list-none gap-0.5 p-0">
              {renderNodes(node.children, depth + 1, readOnly)}
            </ul>
          ) : null}
        </li>
      );
    });

  const directChildren = currentZoom.children ?? [];

  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="xl"
      data-slot="memory-tree"
      aria-label={label}
      className={cn("flex min-h-0 min-w-0 flex-col overflow-hidden", className)}
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-charcoal-border p-3">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {rootSwitcher ??
              (spaces && activeSpaceId && onSpaceChange ? (
                <OptionSelect
                  aria-label="Space"
                  value={activeSpaceId}
                  onValueChange={onSpaceChange}
                  options={spaces.map((space) => ({ value: space.id, label: space.name }))}
                />
              ) : (
                <Text size="control" weight="semibold" tone="bright">
                  {root.name}
                </Text>
              ))}
          </div>
          {showSearch ? (
            <SearchField
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              onClear={() => handleQueryChange("")}
              containerClassName="w-48 shrink-0"
            />
          ) : null}
        </div>
        <div className="flex min-w-0 items-center gap-1" data-slot="memory-zoom-bar">
          {parentNode ? (
            <BackButton
              size="sm"
              variant="quiet"
              label={`Back to ${parentNode.name}`}
              onClick={() => setZoom(parentNode.id)}
            />
          ) : null}
          <PathLine label="Memory zoom trail" segments={breadcrumbSegments} className="min-w-0 flex-1" />
        </div>
      </div>

      {showSearch && query.trim() ? (
        <div
          data-slot="memory-search-results"
          className="grid min-h-0 flex-1 gap-1 overflow-y-auto p-2"
        >
          {searchHits.length === 0 ? (
            <EmptyState title="No matching memory" line="Try another name or folder." />
          ) : (
            searchHits.map((hit) => (
              <ListRow
                key={hit.node.id}
                label={hit.node.name}
                description={hit.path.slice(0, -1).map((segment) => segment.name).join(" / ")}
                leading={nodeIcon(hit.node)}
                badge={
                  hasOutsideProvenance(hit.node) ? (
                    <Badge tone="amber">{hit.node.provenanceLabel ?? "From outside"}</Badge>
                  ) : undefined
                }
                trailing={<VisibilityIndicator visibility={hit.node.visibility} />}
                onOpen={() => jumpToHit(hit)}
              />
            ))
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {directChildren.length === 0 ? (
            <EmptyState title={emptyTitle} />
          ) : (
            <ul role="tree" aria-label={currentZoom.name} className="m-0 grid list-none gap-0.5 p-0">
              {renderNodes(directChildren, 0, Boolean(currentZoom.readOnly))}
            </ul>
          )}
        </div>
      )}
    </Surface>
  );
}
