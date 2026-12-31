import {
  getGitHistoryItemColor,
  getGitHistoryItemLaneIndex,
  type GitHistoryItemViewModel,
} from "./git-history-graph";
import type { GitHistoryGraphColorId } from "./git-history-types";

export const SWIMLANE_WIDTH = 11;
const SWIMLANE_CURVE_RADIUS = 5;
/** How far a lane bends before it goes straight on, in a row taller than that. */
const BEND_HEIGHT = 12;
export const CIRCLE_RADIUS = 3.5;
export const CIRCLE_STROKE_WIDTH = 1.5;

/** Where the lines and the dot of one commit's row go, in a row of any height. */
export function graphRow(
  viewModel: GitHistoryItemViewModel,
  height: number,
  visibleWidth?: number,
) {
  const middle = height / 2;
  const historyItem = viewModel.historyItem;
  const inputSwimlanes = viewModel.inputSwimlanes;
  const outputSwimlanes = viewModel.outputSwimlanes;
  const inputIndex = inputSwimlanes.findIndex(
    (node) => node.id === historyItem.id,
  );
  const circleIndex = getGitHistoryItemLaneIndex(viewModel);
  const circleColor = getGitHistoryItemColor(viewModel);
  const intersects = (left: number, right: number, extent = 0.5): boolean =>
    visibleWidth === undefined ||
    (right + extent >= 0 && left - extent <= visibleWidth);

  const paths: { d: string; color: GitHistoryGraphColorId }[] = [];
  let outputSwimlaneIndex = 0;

  for (let index = 0; index < inputSwimlanes.length; index += 1) {
    const color = inputSwimlanes[index]!.color;
    if (inputSwimlanes[index]!.id === historyItem.id) {
      if (
        index !== circleIndex &&
        intersects(
          SWIMLANE_WIDTH * Math.min(index, circleIndex + 1),
          SWIMLANE_WIDTH * (index + 1),
          SWIMLANE_WIDTH + 0.5,
        )
      ) {
        paths.push({
          color,
          d: [
            `M ${SWIMLANE_WIDTH * (index + 1)} 0 V ${middle - BEND_HEIGHT}`,
            `A ${SWIMLANE_WIDTH} ${SWIMLANE_WIDTH} 0 0 1 ${SWIMLANE_WIDTH * index} ${middle}`,
            `H ${SWIMLANE_WIDTH * (circleIndex + 1)}`,
          ].join(" "),
        });
      } else if (index === circleIndex && historyItem.parentIds.length > 0) {
        outputSwimlaneIndex += 1;
      }
      continue;
    }

    if (
      outputSwimlaneIndex < outputSwimlanes.length &&
      inputSwimlanes[index]!.id === outputSwimlanes[outputSwimlaneIndex]!.id
    ) {
      if (
        index === outputSwimlaneIndex &&
        intersects(SWIMLANE_WIDTH * (index + 1), SWIMLANE_WIDTH * (index + 1))
      ) {
        paths.push({
          color,
          d: `M ${SWIMLANE_WIDTH * (index + 1)} 0 V ${height}`,
        });
      } else if (
        index !== outputSwimlaneIndex &&
        intersects(
          SWIMLANE_WIDTH * Math.min(index + 1, outputSwimlaneIndex + 1),
          SWIMLANE_WIDTH * Math.max(index + 1, outputSwimlaneIndex + 1),
          SWIMLANE_CURVE_RADIUS + 0.5,
        )
      ) {
        paths.push({
          color,
          d: [
            `M ${SWIMLANE_WIDTH * (index + 1)} 0`,
            `V ${middle - SWIMLANE_CURVE_RADIUS - 1}`,
            `A ${SWIMLANE_CURVE_RADIUS} ${SWIMLANE_CURVE_RADIUS} 0 0 1 ${
              SWIMLANE_WIDTH * (index + 1) - SWIMLANE_CURVE_RADIUS
            } ${middle}`,
            `H ${SWIMLANE_WIDTH * (outputSwimlaneIndex + 1) + SWIMLANE_CURVE_RADIUS}`,
            `A ${SWIMLANE_CURVE_RADIUS} ${SWIMLANE_CURVE_RADIUS} 0 0 0 ${
              SWIMLANE_WIDTH * (outputSwimlaneIndex + 1)
            } ${middle + SWIMLANE_CURVE_RADIUS}`,
            `V ${height}`,
          ].join(" "),
        });
      }
      outputSwimlaneIndex += 1;
    }
  }

  const parentOutputIndices =
    historyItem.parentIds.length > 1 ? new Map<string, number>() : undefined;
  if (parentOutputIndices) {
    for (let index = 0; index < outputSwimlanes.length; index += 1) {
      parentOutputIndices.set(outputSwimlanes[index]!.id, index);
    }
  }
  for (let index = 1; index < historyItem.parentIds.length; index += 1) {
    const parentId = historyItem.parentIds[index]!;
    const parentOutputIndex = parentOutputIndices!.get(parentId);
    if (
      parentOutputIndex === undefined ||
      !intersects(
        SWIMLANE_WIDTH * Math.min(parentOutputIndex, circleIndex + 1),
        SWIMLANE_WIDTH * Math.max(parentOutputIndex + 1, circleIndex + 1),
        SWIMLANE_WIDTH + 0.5,
      )
    ) {
      continue;
    }
    paths.push({
      color: outputSwimlanes[parentOutputIndex]!.color,
      d: [
        `M ${SWIMLANE_WIDTH * parentOutputIndex} ${middle}`,
        `A ${SWIMLANE_WIDTH} ${SWIMLANE_WIDTH} 0 0 1 ${SWIMLANE_WIDTH * (parentOutputIndex + 1)} ${middle + BEND_HEIGHT} V ${height}`,
        `M ${SWIMLANE_WIDTH * parentOutputIndex} ${middle}`,
        `H ${SWIMLANE_WIDTH * (circleIndex + 1)}`,
      ].join(" "),
    });
  }

  const cx = SWIMLANE_WIDTH * (circleIndex + 1);
  if (inputIndex !== -1 && intersects(cx, cx)) {
    paths.push({
      color: inputSwimlanes[inputIndex]!.color,
      d: `M ${SWIMLANE_WIDTH * (circleIndex + 1)} 0 V ${middle}`,
    });
  }
  if (historyItem.parentIds.length > 0 && intersects(cx, cx)) {
    paths.push({
      color: circleColor,
      d: `M ${SWIMLANE_WIDTH * (circleIndex + 1)} ${middle} V ${height}`,
    });
  }

  const cy = middle;
  const width =
    SWIMLANE_WIDTH *
    (Math.max(inputSwimlanes.length, outputSwimlanes.length, 1) + 1);
  const isBoundaryNode =
    viewModel.kind === "incoming-changes" ||
    viewModel.kind === "outgoing-changes";
  const isMergeNode = historyItem.parentIds.length > 1;
  const circleExtent =
    isBoundaryNode || viewModel.kind === "HEAD"
      ? CIRCLE_RADIUS + 3 + CIRCLE_STROKE_WIDTH / 2
      : isMergeNode
        ? CIRCLE_RADIUS + 1
        : CIRCLE_RADIUS;
  const showCircle = intersects(cx, cx, circleExtent);

  return { paths, cx, cy, width, circleColor, isBoundaryNode, isMergeNode, showCircle };
}
