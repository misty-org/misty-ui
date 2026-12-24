import { memo, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";
import { CIRCLE_RADIUS, CIRCLE_STROKE_WIDTH, commitRefs, graphRow, graphTones, SWIMLANE_WIDTH, type CommitGraphEntry, type GitHistoryItemViewModel } from "../../../src/patterns/review/commit_graph";
import { Press } from "../controls/Press";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { hidden } from "../lib/hidden";
import { useLargeText } from "../lib/large_text";

/** More lanes than this would leave no room for what the commits say. */
const mostLanes = 7;
const names = ["blue", "teal", "violet", "green", "amber", "pink"] as const;

function useGraphColors() {
  const [bg, muted, ...tones] = useCSSVariable(["--color-charcoal-bg", "--color-cream-muted", ...names.map((name) => `--color-tone-${name}`)]).map(String);
  return (id: keyof typeof graphTones | "bg") => {
    if (id === "bg") return bg;
    const tone = graphTones[id];
    return tone === "muted" ? muted : tones[names.indexOf(tone)];
  };
}

/** How wide the lanes of these rows are together, so every row's words start in one line. */
export const graphWidth = (rows: readonly GitHistoryItemViewModel[]) =>
  SWIMLANE_WIDTH * (1 + Math.min(mostLanes, rows.reduce((most, row) => Math.max(most, row.inputSwimlanes.length, row.outputSwimlanes.length), 1)));

function Lanes({ row, width, height }: { row: GitHistoryItemViewModel; width: number; height: number }) {
  const color = useGraphColors();
  const { paths, cx, cy, circleColor, isMergeNode, showCircle } = graphRow(row, height, width);
  const head = row.kind === "HEAD";
  const fill = color(circleColor);
  return (
    <Svg width={width} height={height}>
      {paths.map((path) => <Path key={path.d} d={path.d} fill="none" stroke={color(path.color)} strokeLinecap="round" strokeWidth={1.25} />)}
      {showCircle ? <Circle cx={cx} cy={cy} r={head ? CIRCLE_RADIUS + 3 : isMergeNode ? CIRCLE_RADIUS + 1 : CIRCLE_RADIUS} fill={fill} /> : null}
      {showCircle && (head || isMergeNode) ? <Circle cx={cx} cy={cy} r={head ? CIRCLE_STROKE_WIDTH + 0.5 : CIRCLE_RADIUS - 1.5} fill={color("bg")} /> : null}
    </Svg>
  );
}

/** One commit in a history, with the lanes of the branches that pass it. */
export const CommitRow = memo(function CommitRow({
  commit,
  lanes,
  width = 0,
  when,
  onPress,
  onLongPress,
}: {
  commit: CommitGraphEntry;
  /** Left out where the commits next to it aren't its neighbors, such as in one file's history. */
  lanes?: GitHistoryItemViewModel;
  width?: number;
  when: string;
  onPress: (sha: string) => void;
  onLongPress?: (commit: CommitGraphEntry) => void;
}) {
  const large = useLargeText();
  const [height, setHeight] = useState(0);
  const refs = commitRefs(commit);
  return (
    <Press
      scrolls
      wash="bg-row-active"
      accessibilityLabel={[commit.subject, commit.author, when, ...refs.map((ref) => ref.name)].filter(Boolean).join(", ")}
      className="min-h-12 flex-row pr-4"
      onPress={() => onPress(commit.sha)}
      onLongPress={onLongPress && (() => onLongPress(commit))}
    >
      {lanes ? (
        <View {...hidden()} style={{ width }} className="ml-1" onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
          {/* It fills the row, whose height follows its words. */}
          {height ? <View className="absolute inset-0"><Lanes row={lanes} width={width} height={height} /></View> : null}
        </View>
      ) : null}
      <View className={lanes ? "min-w-0 flex-1 justify-center gap-0.5 py-1.5 pl-1" : "min-w-0 flex-1 justify-center gap-0.5 py-1.5 pl-4"}>
        <Text numberOfLines={large ? undefined : 2}>{commit.subject}</Text>
        {refs.length ? (
          <View className="flex-row flex-wrap gap-1">
            {refs.slice(0, 3).map((ref) => <Badge key={ref.id} label={ref.name} tone={ref.category === "tags" ? "amber" : ref.category === "remote branches" ? "teal" : "blue"} />)}
            {refs.length > 3 ? <Badge label={`+${refs.length - 3}`} /> : null}
          </View>
        ) : null}
        <Text size="meta" tone="muted" oneLine={!large}>
          {commit.author} · {when} · <Text mono size="caption" tone="muted">{commit.shortSha}</Text>
        </Text>
      </View>
    </Press>
  );
});
