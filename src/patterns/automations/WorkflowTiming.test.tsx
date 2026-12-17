import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { workflowTimingGroups } from "./WorkflowTiming";
import { WorkflowOutput } from "./WorkflowOutput";

afterEach(cleanup);

const one = { branch: 1, name: "Check types", startMs: 1000, durationMs: 2000 };
const two = { branch: 2, name: "Run tests", startMs: 2000, durationMs: 4000 };
const three = { branch: 3, name: "Review", startMs: 4000, durationMs: 2000 };
const next = { branch: 2, name: "Publish", startMs: 6000, durationMs: 300 };

it("groups real overlap in start order, with a separate row for touching intervals", () => {
  const steps = [next, three, two, one];
  expect(workflowTimingGroups(steps)).toEqual([[one, two, three], [next]]);
  expect(steps[0]).toBe(next);
});

it("shows timings only on review and drops them with the private result", async () => {
  let invalidate = () => {};
  render(
    <WorkflowOutput
      source={{
        key: "owner",
        current: () => true,
        onInvalidate(clear) {
          invalidate = clear;
          return () => {};
        },
        async read(_signal, timing) {
          timing?.([two, one, next]);
          return "All clear";
        },
      }}
    />,
  );
  expect(screen.queryByText("Run tests")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Check results" }));
  await screen.findByText("All clear");
  expect(screen.getByText("Elapsed 5.3 s")).toBeTruthy();
  expect(screen.getByText("Overlapping steps")).toBeTruthy();
  expect(screen.getByText("Branch 2 · +1.0 s · 4.0 s")).toBeTruthy();
  act(invalidate);
  expect(screen.queryByText("Run tests")).toBeNull();
  expect(screen.queryByText("All clear")).toBeNull();
});
