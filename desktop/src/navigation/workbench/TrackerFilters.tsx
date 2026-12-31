import { OptionSelect } from "../../controls/OptionSelect";
import { SearchField } from "../../controls/SearchField";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import {
  MenuCheckItem,
  MenuItem,
  MenuSeparator,
} from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import {
  issueFilterLabelChoices,
  issueFilterAssigneeChoices,
} from "@misty-ui/shared/navigation/workbench/trackerChoices";
import { clampAutomationListSearchQueryInput } from "@misty-ui/shared/navigation/workbench/listControls";
import type { TrackerRecord } from "@misty-ui/shared/navigation/workbench/trackerGroups";
import { labelLimit, type TrackerFilterValues } from "@misty-ui/shared/navigation/workbench/trackerViews";

export type InboxFilters = TrackerFilterValues & { choices: string };
export type ProjectOption = { projectId: string; project: string };

export function TrackerFilters({
  prs,
  projects,
  rows,
  filters,
  update,
}: {
  prs: boolean;
  projects: readonly ProjectOption[];
  rows: readonly TrackerRecord[];
  filters: InboxFilters;
  update(change: Partial<InboxFilters>): void;
}) {
  const { hiddenProjects, labels, choices } = filters;
  const visibleProjects = projects.filter(
    (p) => !hiddenProjects.includes(p.projectId),
  );
  const limit = labelLimit(prs);
  const names = [...new Set(rows.flatMap((row) => row.labels))].sort();
  const visible = issueFilterLabelChoices(
    names.map((name) => ({ name, color: null })),
    labels,
    choices,
  );
  const people = (values: string[], selected: string) => {
    const logins = [...new Set(values.filter(Boolean))].sort();
    const options = issueFilterAssigneeChoices(
      logins.map((login) => ({ login, name: null })),
      selected || undefined,
      choices,
    );
    const items = new Set(options.map((item) => item.login));
    if (selected) items.add(selected);
    return [...items].map((value) => ({ value, label: value }));
  };
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 @sm:grid-cols-2 @2xl:grid-cols-3">
      <OptionSelect
        aria-label="Involvement"
        value={filters.involvement}
        onValueChange={(involvement) => update({ involvement })}
        options={[
          { value: "all", label: "Everyone" },
          { value: "authored", label: "Authored by me" },
          {
            value: "reviewing",
            label: prs ? "Review requested" : "Assigned to me",
          },
        ]}
      />
      <OptionSelect
        aria-label="Sort by"
        value={filters.order}
        onValueChange={(order) => update({ order })}
        options={[
          { value: "involvement", label: "By involvement" },
          { value: "updated", label: "Recently updated" },
          { value: "created", label: "Newest first" },
        ]}
      />
      {prs && (
        <OptionSelect
          aria-label="Draft status"
          value={filters.draft}
          onValueChange={(draft) => update({ draft })}
          options={[
            { value: "", label: "Any status" },
            { value: "draft", label: "Only drafts" },
            { value: "ready", label: "Ready" },
          ]}
        />
      )}
      {(projects.length > 1 || hiddenProjects.length > 0) && (
        <DropdownMenu>
          <MenuTrigger
            label="Teams"
            value={
              hiddenProjects.length
                ? visibleProjects.length + " teams"
                : "All teams"
            }
          />
          <DropdownMenuContent aria-label="Teams">
            <MenuCheckItem
              label="Show all"
              checked={!hiddenProjects.length}
              onCheckedChange={(shown) =>
                update({
                  hiddenProjects: shown ? [] : projects.map((p) => p.projectId),
                })
              }
            />
            <MenuSeparator />
            {projects.map(({ projectId, project }) => (
              <MenuCheckItem
                key={projectId}
                label={project}
                checked={!hiddenProjects.includes(projectId)}
                onCheckedChange={(shown) =>
                  update({
                    hiddenProjects: shown
                      ? hiddenProjects.filter((id) => id !== projectId)
                      : [...hiddenProjects, projectId],
                  })
                }
              />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <SearchField
        aria-label="Find labels or people"
        placeholder="Find labels or people"
        value={choices}
        onChange={(e) =>
          update({
            choices: clampAutomationListSearchQueryInput(e.target.value),
          })
        }
      />
      <DropdownMenu>
        <MenuTrigger
          label="Labels"
          value={labels.length ? labels.join(", ") : "All labels"}
        />
        <DropdownMenuContent aria-label="Labels">
          {!!labels.length && (
            <>
              <MenuItem
                label="Clear labels"
                onSelect={() => update({ labels: [] })}
              />
              <MenuSeparator />
            </>
          )}
          {!visible.length && <MenuItem label="No matching labels" disabled />}
          {visible.map(({ name }) => (
            <MenuCheckItem
              key={name}
              label={name}
              checked={labels.includes(name)}
              disabled={!labels.includes(name) && labels.length >= limit}
              reason={"Select up to " + limit + " labels."}
              onCheckedChange={(next) =>
                update({
                  labels: next
                    ? [...labels, name].slice(0, limit)
                    : labels.filter((value) => value !== name),
                })
              }
            />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <OptionSelect
        aria-label={prs ? "Reviewer" : "Assignee"}
        value={filters.person}
        onValueChange={(person) => update({ person })}
        options={[
          { value: "", label: prs ? "All reviewers" : "All assignees" },
          ...people(
            rows.flatMap((row) => row.people),
            filters.person,
          ),
        ]}
      />
      <OptionSelect
        aria-label="Author"
        value={filters.author}
        onValueChange={(author) => update({ author })}
        options={[
          { value: "", label: "All authors" },
          ...people(
            rows.map((row) => row.author),
            filters.author,
          ),
        ]}
      />
    </div>
  );
}
