import * as Haptics from "expo-haptics";
import { ChevronDown, ChevronLeft, ChevronRight, FileText, Folder, Lock, User, Users } from "lucide-react-native";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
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
} from "../../../src/patterns/memory_tree_model";
import { Press } from "../controls/Press";
import { SearchField } from "../controls/SearchField";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { EmptyState } from "../feedback/EmptyState";
import { Icon } from "../icons/Icon";
import { RowGroup } from "../layout/RowGroup";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import { ActionSheet } from "../overlays/ActionSheet";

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

export interface PhoneMemoryTreeProps {
  /** Root node for the active Space (Space -> You / Teammates -> nested folders -> files). */
  root: MemoryTreeNode;
  /** Spaces available in the Space picker header. */
  spaces?: readonly MemoryTreeSpace[];
  /** Active Space id paired with `spaces`. */
  activeSpaceId?: string;
  /** Called when the person picks another Space. */
  onSpaceChange?: (spaceId: string) => void;
  /** Optional custom Space header control replacing the built-in Space picker button. */
  spaceHeader?: ReactNode;
  /** Controlled zoomed node id; omit to manage level-by-level zoom internally. */
  zoomedNodeId?: string | null;
  onZoomChange?: (nodeId: string) => void;
  /** Currently selected memory file id. */
  selectedId?: string | null;
  /** Called when a file is pressed. */
  onSelect?: (node: MemoryTreeNode) => void;
  /** Node id highlighted after a search jump. */
  highlightedId?: string | null;
  /** Enables the search jump bar. Defaults to true. */
  searchable?: boolean;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  emptyTitle?: string;
}

function nodeIconOf(node: MemoryTreeNode) {
  if (node.kind === "file") return FileText;
  if (node.kind === "branch") {
    const lower = node.name.trim().toLowerCase();
    if (lower === "you") return User;
    if (lower === "teammates") return Users;
  }
  return Folder;
}

function VisibilityMark({ visibility }: { visibility?: MemoryVisibility }) {
  if (!visibility) return null;
  if (visibility === "public") {
    return (
      <View className="flex-row items-center gap-1">
        <Text size="caption" tone={null} className="text-tone-green">
          ●
        </Text>
        <Badge label="Public" tone="green" />
      </View>
    );
  }
  return (
    <Text size="caption" tone="muted" accessibilityLabel="Private">
      ○
    </Text>
  );
}

/**
 * Zoomable level-by-level Memory tree for phone with a Space picker header, breadcrumb back
 * navigation, You and Teammates branches, public/private indicators, read-only and external
 * provenance ("From outside") badges, search jump, and 45pt minimum touch targets.
 */
export function PhoneMemoryTree({
  root,
  spaces = [],
  activeSpaceId,
  onSpaceChange,
  spaceHeader,
  zoomedNodeId: controlledZoomId,
  onZoomChange,
  selectedId,
  onSelect,
  highlightedId: controlledHighlightId,
  searchable = true,
  searchQuery: controlledQuery,
  onSearchChange,
  searchPlaceholder = "Jump to memory",
  emptyTitle = "No memory items here",
}: PhoneMemoryTreeProps) {
  const large = useLargeText();
  const [localZoomId, setLocalZoomId] = useState(root.id);
  const [localQuery, setLocalQuery] = useState("");
  const [localHighlightId, setLocalHighlightId] = useState<string | null>(null);
  const [spaceSheetOpen, setSpaceSheetOpen] = useState(false);

  useEffect(() => {
    setLocalZoomId(root.id);
  }, [root.id]);

  const rawZoomId = controlledZoomId ?? localZoomId;
  const currentZoom = useMemo(
    () => findMemoryNode(root, rawZoomId) ?? root,
    [root, rawZoomId],
  );
  const trail = useMemo(
    () => getMemoryNodePath(root, currentZoom.id),
    [root, currentZoom.id],
  );
  const parentNode = trail.length > 1 ? (trail[trail.length - 2] ?? null) : null;
  const query = controlledQuery ?? localQuery;
  const activeHighlightId = controlledHighlightId ?? localHighlightId;

  const setZoom = (nodeId: string) => {
    if (controlledZoomId === undefined) setLocalZoomId(nodeId);
    onZoomChange?.(nodeId);
  };

  const setQuery = (next: string) => {
    if (controlledQuery === undefined) setLocalQuery(next);
    onSearchChange?.(next);
  };

  const searchHits = useMemo(
    () => (searchable && query.trim() ? searchMemoryNodes(root, query) : []),
    [searchable, query, root],
  );

  const handleJumpToHit = (hit: MemorySearchHit) => {
    void Haptics.selectionAsync();
    const parent = hit.path[hit.path.length - 2] ?? root;
    setZoom(isMemoryContainer(hit.node) ? hit.node.id : parent.id);
    if (controlledHighlightId === undefined) setLocalHighlightId(hit.node.id);
    if (hit.node.kind === "file") onSelect?.(hit.node);
    setQuery("");
  };

  const activeSpaceName =
    spaces.find((space) => space.id === activeSpaceId)?.name ?? root.name;
  const canPickSpace = spaces.length > 0 && Boolean(onSpaceChange);
  const items = currentZoom.children ?? [];
  const inheritedReadOnly = trail.some((node) => Boolean(node.readOnly));

  return (
    <View className="flex-1 bg-charcoal-bg">
      <View className="gap-2 border-b-[0.5px] border-charcoal-border px-3 py-2.5">
        {spaceHeader ?? (
          <Press
            disabled={!canPickSpace}
            accessibilityLabel={
              canPickSpace ? `Space ${activeSpaceName}, switch Space` : activeSpaceName
            }
            accessibilityState={{ disabled: !canPickSpace }}
            wash="rounded-lg bg-control-active"
            className="min-h-11 flex-row items-center justify-between gap-2 rounded-lg px-2"
            onPress={() => {
              void Haptics.selectionAsync();
              setSpaceSheetOpen(true);
            }}
          >
            <View className="min-w-0 flex-1">
              <Text size="caption" tone="muted">
                Space
              </Text>
              <Text oneLine={!large} size="page" weight="semibold" tone="bright">
                {activeSpaceName}
              </Text>
            </View>
            {canPickSpace ? <Icon icon={ChevronDown} size="detail" color="cream-muted" /> : null}
          </Press>
        )}

        {searchable ? (
          <SearchField
            label={searchPlaceholder}
            value={query}
            onChangeText={setQuery}
          />
        ) : null}

        <View className="min-h-10 flex-row items-center gap-1">
          {parentNode ? (
            <Press
              accessibilityLabel={`Back to ${parentNode.name}`}
              wash="rounded-lg bg-control-active"
              className="min-h-10 min-w-10 flex-row items-center gap-1 rounded-lg px-2"
              onPress={() => {
                void Haptics.selectionAsync();
                setZoom(parentNode.id);
              }}
            >
              <Icon icon={ChevronLeft} color="cream-bright" />
              <Text size="meta" weight="medium" tone="bright">
                {parentNode.name}
              </Text>
            </Press>
          ) : null}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row items-center gap-1 px-1"
            className="min-w-0 flex-1"
          >
            {trail.map((segment, index) => {
              const isCurrent = index === trail.length - 1;
              return (
                <View key={segment.id} className="flex-row items-center gap-1">
                  {index > 0 ? <Icon icon={ChevronRight} size="detail" color="cream-muted" /> : null}
                  {isCurrent ? (
                    <View className="min-h-10 justify-center px-1.5">
                      <Text size="meta" weight="medium" tone="bright">
                        {segment.name}
                      </Text>
                    </View>
                  ) : (
                    <Press
                      accessibilityLabel={`Jump back to ${segment.name}`}
                      wash="rounded-lg bg-control-active"
                      className="min-h-10 justify-center rounded-lg px-2"
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setZoom(segment.id);
                      }}
                    >
                      <Text size="meta" tone="muted">
                        {segment.name}
                      </Text>
                    </Press>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="py-3 gap-2">
        {searchable && query.trim() ? (
          searchHits.length === 0 ? (
            <EmptyState title="No matching memory" line="Try another file or folder name." />
          ) : (
            <RowGroup>
              {searchHits.map((hit) => {
                const trailLabel = hit.path
                  .slice(0, -1)
                  .map((part) => part.name)
                  .join(" / ");
                return (
                  <Press
                    key={hit.node.id}
                    scrolls
                    accessibilityLabel={[
                      hit.node.name,
                      trailLabel && `in ${trailLabel}`,
                      hit.node.visibility,
                      hasOutsideProvenance(hit.node) && (hit.node.provenanceLabel ?? "From outside"),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    wash="rounded-lg bg-row-active"
                    className="min-h-12 flex-row items-center gap-3 rounded-lg px-2.5 py-2"
                    onPress={() => handleJumpToHit(hit)}
                  >
                    <Icon icon={nodeIconOf(hit.node)} color="cream-muted" />
                    <View className="min-w-0 flex-1 gap-0.5">
                      <Text oneLine={!large} tone="bright">
                        {hit.node.name}
                      </Text>
                      {trailLabel ? (
                        <Text oneLine={!large} size="caption" tone="muted">
                          {trailLabel}
                        </Text>
                      ) : null}
                    </View>
                    <VisibilityMark visibility={hit.node.visibility} />
                  </Press>
                );
              })}
            </RowGroup>
          )
        ) : items.length === 0 ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <RowGroup>
            {items.map((node) => {
              const container = isMemoryContainer(node);
              const readOnly = Boolean(node.readOnly || inheritedReadOnly);
              const outside = hasOutsideProvenance(node);
              const highlighted = activeHighlightId === node.id;
              const selected = selectedId === node.id;
              const childCount = countDirectChildren(node);
              const spoken = [
                node.name,
                container ? `${childCount} ${childCount === 1 ? "item" : "items"}` : "file",
                node.visibility,
                readOnly && "read-only",
                outside && (node.provenanceLabel ?? "From outside"),
                node.detail,
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <Press
                  key={node.id}
                  scrolls
                  accessibilityLabel={spoken}
                  accessibilityState={{ selected }}
                  wash="rounded-lg bg-row-active"
                  className={cn(
                    "min-h-12 flex-row items-center gap-3 rounded-lg px-2.5 py-2",
                    selected && "bg-control-active",
                    highlighted && "border-[0.5px] border-cream bg-control-hover",
                  )}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    if (container) {
                      setZoom(node.id);
                    } else {
                      onSelect?.(node);
                    }
                  }}
                >
                  <Icon icon={nodeIconOf(node)} color="cream-muted" />
                  <View className="min-w-0 flex-1 gap-1">
                    <Text
                      oneLine={!large}
                      weight={selected || highlighted ? "medium" : "normal"}
                      tone={selected || highlighted ? "bright" : "default"}
                    >
                      {node.name}
                    </Text>
                    {node.detail || readOnly || outside ? (
                      <View className="flex-row flex-wrap items-center gap-1.5">
                        {node.detail ? (
                          <Text size="caption" tone="muted">
                            {node.detail}
                          </Text>
                        ) : null}
                        {readOnly ? (
                          <Badge
                            label="Read-only"
                            mark={<Icon icon={Lock} size="detail" color="cream-muted" />}
                          />
                        ) : null}
                        {outside ? (
                          <Badge label={node.provenanceLabel ?? "From outside"} tone="amber" />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-2">
                    <VisibilityMark visibility={node.visibility} />
                    {container ? (
                      <>
                        <Text size="caption" tone="muted" className="tabular-nums">
                          {childCount}
                        </Text>
                        <Icon icon={ChevronRight} size="detail" color="cream-muted" />
                      </>
                    ) : null}
                  </View>
                </Press>
              );
            })}
          </RowGroup>
        )}
      </ScrollView>

      {canPickSpace ? (
        <ActionSheet
          open={spaceSheetOpen}
          onClose={() => setSpaceSheetOpen(false)}
          label="Switch Space"
          rows={spaces.map((space) => ({
            label: space.name,
            selected: space.id === activeSpaceId,
            onPress: () => onSpaceChange?.(space.id),
          }))}
        />
      ) : null}
    </View>
  );
}
