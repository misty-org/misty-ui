// Adapted from T3 Code SavedViewsMenu.tsx and client-runtime/savedViews.ts.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import { RenameItemDialog } from "../../patterns/RenameItemDialog";
import { isAutomationListSearchQueryTooLarge } from "./list_controls";
import type { TrackerState } from "./TrackerInbox";

export interface TrackerPreferences {
  query: string;
  label: string;
  /** Older saved views carry only the first label. */
  labels?: string[];
  hiddenProjects?: string[];
  author?: string;
  person: string;
  involvement: string;
  order: string;
  draft: string;
  state: TrackerState;
}
export type TrackerView = {
  id: string;
  name: string;
  preferences: TrackerPreferences;
};
export interface TrackerViewStore {
  views: readonly TrackerView[];
  persist(
    update: (current: readonly TrackerView[]) => readonly TrackerView[],
  ): void;
}

const SAVED_VIEW_NAME_MAX_LENGTH = 80;
function savedViewNameError(
  name: string,
  views: readonly TrackerView[],
  editingId?: string,
) {
  const trimmed = name.trim();
  if (!trimmed) return "Enter a name for this view.";
  if (trimmed.length > SAVED_VIEW_NAME_MAX_LENGTH)
    return "Use 80 characters or fewer.";
  return views.some(
    (view) =>
      view.id !== editingId &&
      view.name.toLowerCase() === trimmed.toLowerCase(),
  )
    ? "A view with this name already exists."
    : null;
}

export function viewFilters(prefs: TrackerPreferences) {
  const {
    label,
    labels,
    hiddenProjects,
    author,
    state: _state,
    ...rest
  } = prefs;
  return {
    ...rest,
    labels: labels ?? (label ? [label] : []),
    author: author ?? "",
    hiddenProjects: hiddenProjects ?? [],
  };
}

function matches(view: TrackerView, prefs: TrackerPreferences) {
  const saved = viewFilters(view.preferences);
  const current = viewFilters(prefs);
  return (
    view.preferences.state === prefs.state &&
    (Object.keys(current) as (keyof typeof current)[]).every((key) => {
      const value = current[key];
      const previous = saved[key];
      return Array.isArray(value) && Array.isArray(previous)
        ? value.length === previous.length &&
            value.every((entry) => previous.includes(entry))
        : value === previous;
    })
  );
}

export function TrackerViews({
  store,
  preferences,
  prs,
  onApply,
}: {
  store: TrackerViewStore;
  preferences: TrackerPreferences;
  prs: boolean;
  onApply: (preferences: TrackerPreferences) => void;
}) {
  const { views, persist } = store;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{
    id?: string;
    name: string;
    update?: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState<TrackerView | null>(null);
  const selected =
    views.find((view) => view.id === selectedId) ??
    views.find((view) => matches(view, preferences));
  const modified = selected && !matches(selected, preferences);
  const label = prs ? "Saved pull request views" : "Saved issue views";
  const suggested =
    preferences.involvement === "reviewing"
      ? prs
        ? "PRs requesting my review"
        : "Issues assigned to me"
      : "";
  const saveName = async (name: string) => {
    if (!editor) return;
    const id = editor.id ?? crypto.randomUUID();
    persist((current) => {
      const error = savedViewNameError(name, current, editor.id);
      if (error) throw new Error(error);
      if (
        (!editor.id || editor.update) &&
        isAutomationListSearchQueryTooLarge(preferences.query)
      )
        throw new Error("Search text exceeds 2 KB.");
      if (editor.id && !current.some((view) => view.id === editor.id))
        throw new Error("This view was removed. Save it as a new view.");
      return editor.id
        ? current.map((view) =>
            view.id === id
              ? {
                  ...view,
                  name,
                  preferences: editor.update ? preferences : view.preferences,
                }
              : view,
          )
        : [...current, { id, name, preferences }];
    });
    setSelectedId(id);
  };
  return (
    <>
      <DropdownMenu>
        <MenuTrigger
          iconOnly
          icon={selected && !modified ? BookmarkCheck : Bookmark}
          label={label}
        />
        <DropdownMenuContent aria-label={label}>
          {views.map((view) => (
            <MenuItem
              key={view.id}
              label={view.name}
              icon={selected === view && !modified ? Check : Bookmark}
              onSelect={() => {
                setSelectedId(view.id);
                onApply(view.preferences);
              }}
            />
          ))}
          {!!views.length && <MenuSeparator />}
          <MenuItem
            label="Save current view"
            icon={Plus}
            onSelect={() => setEditor({ name: suggested })}
          />
          {selected && (
            <>
              {modified && (
                <MenuItem
                  label={"Update " + selected.name}
                  icon={Save}
                  onSelect={() =>
                    setEditor({
                      id: selected.id,
                      name: selected.name,
                      update: true,
                    })
                  }
                />
              )}
              <MenuItem
                label="Rename view"
                icon={Pencil}
                onSelect={() =>
                  setEditor({ id: selected.id, name: selected.name })
                }
              />
              <MenuItem
                label="Delete view"
                danger
                icon={Trash2}
                onSelect={() => setDeleting(selected)}
              />
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {editor && (
        <RenameItemDialog
          key={editor.id ?? "new"}
          title={
            editor.update
              ? "Update filters"
              : editor.id
                ? "Rename view"
                : "Save current view"
          }
          initialName={editor.name}
          onClose={() => setEditor(null)}
          onConfirm={saveName}
        />
      )}
      {deleting && (
        <ConfirmDeleteDialog
          open
          title={"Delete “" + deleting.name + "”?"}
          what="This removes the saved filters from this device. Project items stay in place."
          onOpenChange={(open) => {
            if (!open) setDeleting(null);
          }}
          onConfirm={() => {
            persist((current) => current.filter((v) => v.id !== deleting.id));
            setSelectedId(null);
          }}
        />
      )}
    </>
  );
}
