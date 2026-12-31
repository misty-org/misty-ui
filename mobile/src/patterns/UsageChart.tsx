import { useMemo, useState } from "react";
import { View } from "react-native";
import Svg, { G, Line, Path } from "react-native-svg";
import { buildChart, valueToY, VIEW_HEIGHT, VIEW_WIDTH, type UsageChartMetric } from "@misty-ui/shared/patterns/usage/usageChart";
import type { UsageDashboardReport } from "@misty-ui/shared/patterns/usage/usageDashboardTypes";
import { formatTokens, formatUsd } from "@misty-ui/shared/patterns/usage/usageFormat";
import { periodLabel, periodSummary } from "@misty-ui/shared/patterns/usage/usageSummary";
import { Text } from "../display/Text";
import { cn } from "../lib/classNames";
import { hidden } from "../lib/hidden";
import { useThemeColor } from "../lib/theme";

const fills = ["bg-state-working", "bg-tone-green", "bg-state-waiting", "bg-cream-bright", "bg-state-failed"];

/** The dot that says which line of the chart is whose. */
export function SeriesDot({ index }: { index: number }) {
  return <View className={cn("size-2 rounded-full", fills[index % fills.length])} />;
}

/** What was used over time, a line for each provider. A finger along it reads one day or hour. */
export function UsageChart({ report, providers, metric, label }: { report: UsageDashboardReport; providers: readonly string[]; metric: UsageChartMetric; label: (provider: string) => string }) {
  const { periods, byPeriod } = report;
  const { scale, stepX, paths, columns } = useMemo(() => buildChart(periods, byPeriod, metric, providers, new Set()), [periods, byPeriod, metric, providers]);
  const lines = [useThemeColor("state-working"), useThemeColor("tone-green"), useThemeColor("state-waiting"), useThemeColor("cream-bright"), useThemeColor("state-failed")];
  const grid = useThemeColor("charcoal-border");
  const cursor = useThemeColor("cream-muted");
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number>();
  const last = periods.length - 1;
  if (last < 0) return null;
  const at = Math.min(last, picked ?? last);
  const column = columns[at];
  const format = metric === "tokens" ? formatTokens : formatUsd;
  const detail = periodSummary(report, periods[at] ?? "", column?.total ?? 0, metric);
  const bands = column?.bands.filter((band) => band.value > 0) ?? [];
  const seriesOf = (provider: string) => report.providers.indexOf(provider);
  const read = (x: number) => width > 0 && setPicked(Math.round(Math.max(0, Math.min(1, x / width)) * last));
  return (
    <View className="gap-2">
      <View className="min-h-10 gap-1">
        <Text size="meta" weight="medium" className="tabular-nums">{detail}</Text>
        <View className="flex-row flex-wrap gap-x-3">
          {bands.map((band) => (
            <View key={band.provider} className="flex-row items-center gap-1.5">
              <SeriesDot index={seriesOf(band.provider)} />
              <Text size="meta" tone="muted" className="tabular-nums">{label(band.provider)} {format(band.value)}</Text>
            </View>
          ))}
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="h-44 justify-between" {...hidden()}>
          {[...scale.ticks].reverse().map((tick) => (
            <Text key={tick} size="caption" tone="muted" className="text-right tabular-nums">{format(tick)}</Text>
          ))}
        </View>
        <View className="min-w-0 flex-1 gap-1.5">
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Usage by period"
            accessibilityValue={{ text: [detail, ...bands.map((band) => `${label(band.provider)} ${format(band.value)}`)].join(", ") }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={({ nativeEvent }) => setPicked(Math.max(0, Math.min(last, at + (nativeEvent.actionName === "increment" ? 1 : -1))))}
            onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={({ nativeEvent }) => read(nativeEvent.locationX)}
            onResponderMove={({ nativeEvent }) => read(nativeEvent.locationX)}
            className="h-44 py-1.5"
          >
            <Svg pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none">
              {scale.ticks.map((tick) => (
                <Line key={tick} x1={0} x2={VIEW_WIDTH} y1={valueToY(tick, scale.max)} y2={valueToY(tick, scale.max)} stroke={grid} vectorEffect="non-scaling-stroke" />
              ))}
              {paths.map((path) => {
                const color = lines[seriesOf(path.provider) % lines.length];
                return (
                  <G key={path.provider}>
                    <Path d={path.area} fill={color} fillOpacity={0.08} />
                    <Path d={path.line} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" />
                  </G>
                );
              })}
              <Line x1={stepX * at} x2={stepX * at} y1={0} y2={VIEW_HEIGHT} stroke={cursor} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            </Svg>
          </View>
          <View className="flex-row justify-between gap-1" {...hidden()}>
            {[...new Set([0, Math.floor(last / 2), last])].map((index) => (
              <Text key={index} size="caption" tone="muted">{periodLabel(periods[index] ?? "", false)}</Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
