// Provider discovery adapted from T3 Code SourceControlSettings, MIT © 2026 T3 Tools Inc.
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";

const labels = {
  missing: "Missing",
  available: "Available",
  verified: "Verified",
  unverified: "Unverified",
  "timed-out": "Timed out",
};
export type SourceControlToolStatus = Record<
  "git" | "github" | "gitlab",
  keyof typeof labels
>;
const tools = [
  ["git", "Git", "git --version"],
  ["github", "GitHub CLI", "gh auth login"],
  ["gitlab", "GitLab CLI", "glab auth login"],
] as const;

export function SourceControlTools({
  status,
  pending,
  failed,
  onCheck,
}: {
  status?: SourceControlToolStatus;
  pending: boolean;
  failed: boolean;
  onCheck(): void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div role="status" className="grid gap-2">
        {status &&
          tools.map(([key, name, command]) => {
            const state = status[key];
            const checked = state === "available" || state === "verified";
            return (
              <div
                key={key}
                className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
              >
                <Text size="control" weight="medium">
                  {name}
                </Text>
                <Text size="meta" tone="muted">
                  {labels[state]}
                </Text>
                {!checked && state !== "missing" && (
                  <Text
                    size="meta"
                    tone="muted"
                    className="ml-auto font-mono"
                    wrap
                  >
                    {command}
                  </Text>
                )}
              </div>
            );
          })}
        {status &&
          Object.values(status).some(
            (value) => value === "unverified" || value === "timed-out",
          ) && (
            <Text size="meta" tone="muted" wrap>
              Check your connection or sign in from Terminal, then try again.
            </Text>
          )}
        {failed && (
          <Text size="control" tone="danger" wrap>
            Couldn’t check local tools. Update the desktop app or try again.
          </Text>
        )}
      </div>
      <div>
        <Button variant="secondary" disabled={pending} onClick={onCheck}>
          {pending
            ? "Checking tools"
            : status
              ? "Check again"
              : "Check local tools"}
        </Button>
      </div>
    </div>
  );
}
