import * as Haptics from "expo-haptics";
import { ChevronDown, ChevronRight, ListChecks, ListTree, Repeat, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { CheckMark } from "../controls/CheckMark";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import type { RowActions } from "../controls/SwipeRow";
import { TagDots, type TagMark } from "../display/TagDot";
import { PriorityMark, TaskStatusMark, taskPriorityName, taskStatusName, type TaskPriority, type TaskStatus } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type TaskDueTone = "overdue" | "soon" | "later";

/** What every view of a task shows the same way: a row and a card. */
export type TaskFactsShown = {
  taskKey: string;
  /** The person left keys out. VoiceOver still says them. */
  hideKey?: boolean;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Whose it is, as a small face. */
  assignee?: ReactNode;
  /** Whose it is, for VoiceOver. */
  assigneeName?: string;
  labels?: readonly TagMark[];
  subtasks?: { done: number; total: number };
  /** The checklist in its description. */
  checklist?: { done: number; total: number };
  due?: string;
  dueTone?: TaskDueTone;
  /** How it repeats, in words. */
  repeats?: string;
  /** Its project's own fields. One that is only on or off has no value. */
  fields?: readonly { name: string; value: string }[];
};

export type TaskRowProps = RowActions &
  TaskFactsShown & {
    onPress: () => void;
    onLongPress?: () => void;
    /** Presses on the status mark, which changes it without opening the task. */
    onStatus?: () => void;
    /** Given while several are picked: whether this one is. Its box takes the status mark's place. */
    checked?: boolean;
    /** Its page is open beside the list. */
    active?: boolean;
    /** How deep it is under the task it is a part of. */
    depth?: number;
    /** Given for a task whose subtasks can show under it. */
    expanded?: boolean;
    onExpand?: () => void;
  };

const dueTones = { overdue: "failed", soon: "waiting", later: "muted" } as const;

export const isClosedTask = (status: TaskStatus) => status === "done" || status === "canceled";

/** A task as VoiceOver says it. */
export const spokenTask = ({ title, taskKey, status, priority, due, subtasks, checklist, repeats, labels = [], assigneeName, fields = [] }: TaskFactsShown) =>
  [
    title,
    taskKey,
    taskStatusName(status),
    priority === "none" ? "" : `${taskPriorityName(priority)} priority`,
    due && `due ${due}`,
    repeats && `repeats ${repeats}`,
    subtasks && `${subtasks.done} of ${subtasks.total} subtasks done`,
    checklist && `${checklist.done} of ${checklist.total} checked`,
    labels.map((label) => label.name).join(", "),
    assigneeName,
    ...fields.map(({ name, value }) => (value ? `${name} ${value}` : name)),
  ]
    .filter(Boolean)
    .join(", ");

function Count({ icon, of: { done, total } }: { icon: LucideIcon; of: { done: number; total: number } }) {
  return (
    <View className="flex-row items-center gap-1">
      <Icon icon={icon} size="detail" color="cream-muted" />
      <Text size="caption" tone="muted" className="tabular-nums">{`${done}/${total}`}</Text>
    </View>
  );
}

/** What a task has besides its title, in one quiet line that wraps. */
export function TaskFactLine({ taskKey, hideKey, status, priority, labels = [], subtasks, checklist, due, dueTone = "later", repeats, fields = [] }: TaskFactsShown) {
  const shown = fields.slice(0, 2);
  return (
    <>
      {hideKey ? null : <Text size="caption" tone="muted" className="tabular-nums">{taskKey}</Text>}
      {priority === "none" ? null : <PriorityMark priority={priority} bare />}
      <TagDots tags={labels} />
      {subtasks ? <Count icon={ListTree} of={subtasks} /> : null}
      {checklist ? <Count icon={ListChecks} of={checklist} /> : null}
      {repeats ? <Icon icon={Repeat} size="detail" color="cream-muted" /> : null}
      {due ? <Text oneLine size="caption" tone={isClosedTask(status) ? "muted" : dueTones[dueTone]} className="min-w-0 shrink">{due}</Text> : null}
      {shown.map(({ name, value }) => <Text key={name} oneLine size="caption" tone="muted" className="min-w-0 shrink">{value || name}</Text>)}
      {fields.length > shown.length ? <Text size="caption" tone="muted">{`+${fields.length - shown.length}`}</Text> : null}
    </>
  );
}

/** One task in a list: its status and title, then its key, priority and what else it has in one quiet line. */
export function TaskRow({ onPress, onLongPress, onStatus, checked, active, depth = 0, expanded, onExpand, accessibilityActions = [], onAccessibilityAction, ...facts }: TaskRowProps) {
  const { title, status, assignee } = facts;
  const picking = checked !== undefined;
  const folds = onExpand ? { name: "expand", label: expanded ? "Hide subtasks" : "Show subtasks" } : undefined;
  return (
    <Press
      scrolls
      accessibilityRole={picking ? "checkbox" : "button"}
      accessibilityLabel={spokenTask(facts)}
      active={active}
      accessibilityState={{ checked, expanded, selected: active }}
      accessibilityActions={folds ? [...accessibilityActions, folds] : accessibilityActions}
      onAccessibilityAction={(event) => (event.nativeEvent.actionName === "expand" ? onExpand?.() : onAccessibilityAction?.(event))}
      wash="bg-row-active"
      className={cn("flex-row pr-4", checked ? "bg-row-active" : "bg-charcoal-bg")}
      style={depth ? { paddingLeft: Math.min(depth, 6) * 20 } : undefined}
      onPress={onPress}
      onLongPress={
        onLongPress &&
        (() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onLongPress();
        })
      }
    >
      <Press disabled={picking || !onStatus} wash="" className="pt-3 pr-3 pb-2 pl-4" onPress={onStatus}>
        {picking ? <CheckMark checked={checked} /> : <TaskStatusMark status={status} bare />}
      </Press>
      <View className="min-w-0 flex-1 gap-0.5 py-2.5">
        <Text numberOfLines={2} weight="medium" tone={isClosedTask(status) ? "muted" : "bright"}>{title}</Text>
        <View className="min-h-4 flex-row flex-wrap items-center gap-x-2 gap-y-0.5"><TaskFactLine {...facts} /></View>
      </View>
      {onExpand ? (
        <View className="justify-center pl-1"><IconButton label={expanded ? "Hide subtasks" : "Show subtasks"} icon={expanded ? ChevronDown : ChevronRight} onPress={onExpand} /></View>
      ) : null}
      {assignee ? <View className="justify-center pl-3">{assignee}</View> : null}
    </Press>
  );
}

/** The heading over a group of tasks, which folds it. */
export function TaskGroupHeading({
  title,
  count,
  open,
  onToggle,
  action,
}: {
  title: string;
  /** Left out while it isn't known. */
  count?: number;
  open: boolean;
  onToggle: () => void;
  /** What its button does, such as adding a task under it. */
  action?: { label: string; icon: LucideIcon; onPress: () => void };
}) {
  const heading = (
    <Press
      scrolls
      accessibilityLabel={count === undefined ? title : `${title}, ${count} ${count === 1 ? "task" : "tasks"}`}
      accessibilityState={{ expanded: open }}
      wash="rounded-md bg-row-active"
      className="mx-2 mt-2 min-h-8 flex-row items-center gap-1.5 self-start rounded-md px-2"
      onPress={onToggle}
    >
      <Text size="meta" tone="muted" weight="medium">{title}</Text>
      {count === undefined ? null : <Text size="meta" tone="muted" className="tabular-nums">{count}</Text>}
      <Icon icon={open ? ChevronDown : ChevronRight} size="detail" color="cream-muted" />
    </Press>
  );
  return (
    <View className="min-h-10 flex-row items-end justify-between pr-2.5">
      <View className="min-w-0 shrink">{heading}</View>
      {action ? <IconButton label={`${action.label}, ${title}`} icon={action.icon} onPress={action.onPress} /> : null}
    </View>
  );
}
