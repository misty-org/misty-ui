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
import {
  matchesView,
  suggestedViewName,
  withSavedView,
  type TrackerPreferences,
  type TrackerView,
} from "@misty-ui/shared/navigation/workbench/trackerViews";
export type { TrackerPreferences, TrackerView } from "@misty-ui/shared/navigation/workbench/trackerViews";

export interface TrackerViewStore {
  views: readonly TrackerView[];
  persist(
    update: (current: readonly TrackerView[]) => readonly TrackerView[],
  ): void;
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
    views.find((view) => matchesView(view, preferences));
  const modified = selected && !matchesView(selected, preferences);
  const label = prs ? "Saved pull request views" : "Saved issue views";
  const suggested = suggestedViewName(preferences.involvement, prs);
  const saveName = async (name: string) => {
    if (!editor) return;
    const id = editor.id ?? crypto.randomUUID();
    persist((current) =>
      withSavedView(
        current,
        { id, name, preferences },
        editor.id ? { update: editor.update } : undefined,
      ),
    );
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
            label="Save view"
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
                : "Save view"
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
