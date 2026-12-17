// Orca project-view-discovery, MIT © 2026 Lovecast Inc.
import { useState } from "react";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";

export interface GithubProjectDirectory {
  viewer: string;
  limited: boolean;
  projects: { url: string; title: string; owner: string; number: number }[];
}

export function ProjectDirectory({
  directory,
  busy,
  onDiscover,
  onChoose,
}: {
  directory?: GithubProjectDirectory;
  busy: boolean;
  onDiscover(): void;
  onChoose(url: string): void;
}) {
  const [filter, setFilter] = useState("");
  const needle = filter.trim().toLowerCase();
  const projects = directory?.projects.filter((item) =>
    [item.owner, item.title, "#" + item.number].some((v) =>
      v.toLowerCase().includes(needle),
    ),
  );
  return (
    <section aria-label="Find a GitHub project" className="grid min-w-0 gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Button disabled={busy} variant="secondary" onClick={onDiscover}>
          {directory ? "Refresh list" : "Browse projects"}
        </Button>
        <Text size="meta" tone="muted" wrap>
          {directory
            ? "Signed in as @" + directory.viewer
            : "Include your personal and organization projects."}
        </Text>
      </div>
      {directory && (
        <>
          {directory.limited && (
            <Text size="meta" wrap>
              Some projects are missing. Paste a project link to open one
              directly.
            </Text>
          )}
          {!!directory.projects.length && (
            <Input
              aria-label="Filter GitHub projects"
              placeholder="Filter by project, owner or number"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          )}
          {projects?.length ? (
            <div className="misty-scrollbar-rounded grid max-h-72 min-w-0 grid-cols-1 gap-1 overflow-auto">
              {projects.map((item) => (
                <Button
                  key={item.url}
                  variant="quiet"
                  disabled={busy}
                  onClick={() => onChoose(item.url)}
                >
                  <span className="truncate">{item.title}</span>
                  <Text size="meta" tone="muted">
                    {item.owner} #{item.number}
                  </Text>
                </Button>
              ))}
            </div>
          ) : (
            <Text size="meta" tone="muted">
              {needle
                ? "No matching projects."
                : "No projects found for this account."}
            </Text>
          )}
        </>
      )}
    </section>
  );
}
