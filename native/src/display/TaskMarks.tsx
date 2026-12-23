import type { ReactNode } from "react";
import { View, useWindowDimensions } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { taskPriorityName, taskStatusName, type TaskPriority, type TaskStatus } from "../../../src/display/task_words";
import { cn } from "../lib/class_names";
import { useThemeColor, type ThemeColor } from "../lib/theme";

export * from "../../../src/display/task_words";

const line = { fill: "none", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** An 18pt drawing that grows with the text beside it, as icons do. */
function Drawing({ name, bare, children }: { name: string; bare?: boolean; children: ReactNode }) {
  const { fontScale } = useWindowDimensions();
  const size = 18 * Math.min(2, Math.max(1, fontScale));
  return (
    <View
      accessible={!bare}
      accessibilityLabel={bare ? undefined : name}
      accessibilityElementsHidden={bare}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 18 18">{children}</Svg>
    </View>
  );
}

const statusTone: Record<TaskStatus, ThemeColor> = {
  backlog: "cream-muted",
  todo: "cream-muted",
  in_progress: "state-working",
  in_review: "state-waiting",
  done: "state-done",
  canceled: "cream-muted",
};

/** Where a task stands: a dashed ring, a ring, a half, three quarters, a check or a cross. */
export function TaskStatusMark({ status, bare }: { status: TaskStatus; bare?: boolean }) {
  const color = useThemeColor(statusTone[status]);
  return (
    <Drawing name={taskStatusName(status)} bare={bare}>
      <Circle cx={9} cy={9} r={6.8} fill="none" strokeWidth={1.25} stroke={color} strokeDasharray={status === "backlog" ? "2.1 2.2" : undefined} />
      {status === "in_progress" ? <Path d="M9 5.8 A3.2 3.2 0 0 1 9 12.2 Z" fill={color} /> : null}
      {status === "in_review" ? <Path d="M9 9 L9 5.8 A3.2 3.2 0 1 1 5.8 9 Z" fill={color} /> : null}
      {status === "done" ? <Path {...line} d="m6.2 9.1 2 2 3.7-4" stroke={color} /> : null}
      {status === "canceled" ? <Path {...line} d="m6.7 6.7 4.6 4.6M11.3 6.7l-4.6 4.6" stroke={color} /> : null}
    </Drawing>
  );
}

const priorityTone: Record<TaskPriority, ThemeColor> = {
  urgent: "tone-red",
  high: "tone-orange",
  medium: "tone-amber",
  low: "cream-muted",
  none: "cream-muted",
};
const filled: Record<TaskPriority, number> = { urgent: 0, high: 3, medium: 2, low: 1, none: 0 };
const bars = [
  { x: 3.8, y: 10.4, height: 4.1 },
  { x: 7.9, y: 7.4, height: 7.1 },
  { x: 12, y: 4.4, height: 10.1 },
] as const;

/** How much a task matters: a "!" for urgent, one to three bars, or dashes for a task nobody has ranked. */
export function PriorityMark({ priority, bare }: { priority: TaskPriority; bare?: boolean }) {
  const color = useThemeColor(priorityTone[priority]);
  const rest = useThemeColor("charcoal-border-strong");
  return (
    <Drawing name={taskPriorityName(priority)} bare={bare}>
      {priority === "urgent" ? (
        <>
          <Rect x={3} y={3} width={12} height={12} rx={3.5} fill="none" strokeWidth={1.25} stroke={color} />
          <Path {...line} d="M9 6.2v3.3" stroke={color} />
          <Circle cx={9} cy={11.7} r={0.85} fill={color} />
        </>
      ) : priority === "none" ? (
        <Path {...line} d="M3.6 9h1.9M8.05 9h1.9M12.5 9h1.9" stroke={color} />
      ) : (
        bars.map((bar, index) => (
          <Rect key={bar.x} x={bar.x} y={bar.y} width={2.1} height={bar.height} rx={1} fill={index < filled[priority] ? color : rest} />
        ))
      )}
    </Drawing>
  );
}

/** The face of nobody: a dashed ring where whoever has a task would be. */
export function UnassignedFace({ size = "xs", bare }: { size?: "glyph" | "xs" | "sm"; bare?: boolean }) {
  return (
    <View
      accessible={!bare}
      accessibilityLabel={bare ? undefined : "No one"}
      className={cn("rounded-full border border-dashed border-cream-muted", size === "glyph" ? "size-4" : size === "xs" ? "size-5" : "size-7")}
    />
  );
}
