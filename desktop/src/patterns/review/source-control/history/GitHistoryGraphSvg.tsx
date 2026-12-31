import React from "react";
import type { GitHistoryGraphColorId } from "@misty-ui/shared/patterns/review/source-control/history/git-history-types";
import type { GitHistoryItemViewModel } from "@misty-ui/shared/patterns/review/source-control/history/git-history-graph";
import { CIRCLE_RADIUS, CIRCLE_STROKE_WIDTH, graphRow } from "@misty-ui/shared/patterns/review/source-control/history/graph-row";
import { graphTones } from "@misty-ui/shared/patterns/review/source-control/history/graph-tones";

const SWIMLANE_HEIGHT = 24;

export function graphColor(color: GitHistoryGraphColorId): string {
  return graphTones[color] === "muted"
    ? "var(--misty-theme-text-muted)"
    : `var(--color-tone-${graphTones[color]})`;
}

function GraphPath({
  d,
  color,
  strokeWidth = 1,
}: {
  d: string;
  color: GitHistoryGraphColorId;
  strokeWidth?: number;
}): React.JSX.Element {
  return (
    <path
      d={d}
      fill="none"
      stroke={graphColor(color)}
      strokeLinecap="round"
      strokeWidth={strokeWidth}
    />
  );
}

export function GitHistoryGraphSvg({
  viewModel,
  visibleWidth,
}: {
  viewModel: GitHistoryItemViewModel;
  visibleWidth?: number;
}): React.JSX.Element {
  const { paths, cx, cy, width, circleColor, isBoundaryNode, isMergeNode, showCircle } = graphRow(
    viewModel,
    SWIMLANE_HEIGHT,
    visibleWidth,
  );

  return (
    <svg
      aria-hidden="true"
      className="shrink-0 overflow-visible"
      width={width}
      height={SWIMLANE_HEIGHT}
      viewBox={`0 0 ${width} ${SWIMLANE_HEIGHT}`}
    >
      {paths.map((path) => (
        <GraphPath key={path.d} d={path.d} color={path.color} />
      ))}
      {showCircle && viewModel.kind === "HEAD" && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_RADIUS + 3}
            fill={graphColor(circleColor)}
            stroke="var(--misty-theme-bg)"
            strokeWidth={CIRCLE_STROKE_WIDTH}
          />
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_STROKE_WIDTH}
            fill="var(--misty-theme-bg)"
          />
        </>
      )}
      {showCircle && isBoundaryNode && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_RADIUS + 3}
            fill={graphColor(circleColor)}
            stroke="var(--misty-theme-bg)"
            strokeWidth={CIRCLE_STROKE_WIDTH}
          />
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_RADIUS + 1}
            fill="var(--misty-theme-bg)"
            stroke="var(--misty-theme-bg)"
            strokeWidth={CIRCLE_STROKE_WIDTH + 1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_RADIUS + 1}
            fill="none"
            stroke={graphColor(circleColor)}
            strokeDasharray="4 2"
            strokeWidth={CIRCLE_STROKE_WIDTH - 1}
          />
        </>
      )}
      {showCircle &&
        !isBoundaryNode &&
        viewModel.kind !== "HEAD" &&
        isMergeNode && (
          <>
            <circle
              cx={cx}
              cy={cy}
              r={CIRCLE_RADIUS + 1}
              fill={graphColor(circleColor)}
            />
            <circle
              cx={cx}
              cy={cy}
              r={CIRCLE_RADIUS - 1.5}
              fill="var(--misty-theme-bg)"
            />
          </>
        )}
      {showCircle &&
        !isBoundaryNode &&
        viewModel.kind !== "HEAD" &&
        !isMergeNode && (
          <circle
            cx={cx}
            cy={cy}
            r={CIRCLE_RADIUS}
            fill={graphColor(circleColor)}
          />
        )}
    </svg>
  );
}
