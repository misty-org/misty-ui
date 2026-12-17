// Adapted from T3 Code (3230a8a3). Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { describe, expect, it } from "vitest";

import {
  issueFilterLabelChoices,
  type IssueLabelChoice,
} from "../src/navigation/workbench/tracker_choices";

const KNOWN_LABELS: ReadonlyArray<IssueLabelChoice> = [
  { name: "bug", description: "Something is broken", color: "d73a4a" },
  { name: "docs", description: "Documentation updates", color: "0075ca" },
];

describe("issueFilterLabelChoices", () => {
  it("hides a selected label the search does not match, and keeps a matching one's color", () => {
    expect(issueFilterLabelChoices(KNOWN_LABELS, ["bug"], "docs")).toEqual([
      KNOWN_LABELS[1],
    ]);
    expect(issueFilterLabelChoices(KNOWN_LABELS, ["bug"], "zzzz")).toEqual([]);
    expect(issueFilterLabelChoices(KNOWN_LABELS, ["bug"], "broken")).toEqual([
      KNOWN_LABELS[0],
    ]);
  });
});
