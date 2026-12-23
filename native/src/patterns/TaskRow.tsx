import * as Haptics from "expo-haptics";
import { ChevronDown, ChevronRight, ListTree } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import type { RowActions } from "../controls/SwipeRow";
import { TagDots, type TagMark } from "../display/TagDot";
import { PriorityMark, TaskStatusMark, taskPriorityName, taskStatusName, type TaskPriority, type TaskStatus } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";

export type TaskDueTone = "overdue" | "soon" | "later";

export type TaskRowProps = RowActions & {
  taskKey: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Whose it is, as a small face. */
  assignee?: ReactNode;
  /** Whose it is, for VoiceOver. */
  assigneeName?: string;
  labels?: readonly TagMark[];
  subtasks?: { done: number; total: number };
  due?: string;
  dueTone?: TaskDueTone;
  onPress: () => void;
  onLongPress?: () => void;
  /** Presses on the status mark, which changes it without opening the task. */
  onStatus?: () => void;
};

const dueTones = { overdue: "failed", soon: "waiting", later: "muted" } as const;

/** One task in a list: its status and title, then its key, priority and what else it has in one quiet line. */
export function TaskRow({
  taskKey,
  title,
  status,
  priority,
  assignee,
  assigneeName,
  labels = [],
  subtasks,
  due,
  dueTone = "later",
  onPress,
  onLongPress,
  onStatus,
  ...rowActions
}: TaskRowProps) {
  const closed = status === "done" || status === "canceled";
  const spoken = [
    title,
    taskKey,
    taskStatusName(status),
    priority === "none" ? "" : `${taskPriorityName(priority)} priority`,
    due && `due ${due}`,
    subtasks && `${subtasks.done} of ${subtasks.total} subtasks done`,
    labels.map((label) => label.name).join(", "),
    assigneeName,
  ];
  return (
    <Press
      {...rowActions}
      scrolls
      accessibilityLabel={spoken.filter(Boolean).join(", ")}
      wash="bg-row-active"
      className="flex-row bg-charcoal-bg pr-4"
      onPress={onPress}
      onLongPress={
        onLongPress &&
        (() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onLongPress();
        })
      }
    >
      <Press disabled={!onStatus} wash="" className="pt-3 pr-3 pb-2 pl-4" onPress={onStatus}>
        <TaskStatusMark status={status} bare />
      </Press>
      <View className="min-w-0 flex-1 gap-0.5 py-2.5">
        <Text numberOfLines={2} weight="medium" tone={closed ? "muted" : "bright"}>{title}</Text>
        <View className="min-h-4 flex-row items-center gap-2">
          <Text size="caption" tone="muted" className="tabular-nums">{taskKey}</Text>
          {priority === "none" ? null : <PriorityMark priority={priority} bare />}
          <TagDots tags={labels} />
          {subtasks ? (
            <View className="flex-row items-center gap-1">
              <Icon icon={ListTree} size="detail" color="cream-muted" />
              <Text size="caption" tone="muted" className="tabular-nums">{`${subtasks.done}/${subtasks.total}`}</Text>
            </View>
          ) : null}
          {due ? <Text oneLine size="caption" tone={closed ? "muted" : dueTones[dueTone]} className="min-w-0 shrink">{due}</Text> : null}
        </View>
      </View>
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
}: {
  title: string;
  /** Left out while it isn't known. */
  count?: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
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
}
