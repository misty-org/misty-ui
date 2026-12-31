import { PullRequestChecks } from "../../../desktop/src";

export const meta = {
  name: "PullRequestChecks",
  file: "patterns/review/PullRequestChecks.tsx",
  about: "Review failing jobs and pending approvals before the passing checks.",
  wide: false,
  order: 55,
};

export default function Example() {
  return (
    <PullRequestChecks
      checks={[
        { name: "Unit tests", status: "pass" },
        { name: "Build", status: "fail", providerStatus: "TIMED_OUT" },
        {
          name: "Preview deployment",
          status: "pending",
          providerStatus: "manual",
        },
        { name: "Lint", status: "pass" },
      ]}
    />
  );
}
