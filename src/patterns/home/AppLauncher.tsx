import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { cn } from "../../class_names";
import { Text } from "../../display/Text";
import { SidewaysScroll } from "../../layout/SidewaysScroll";
import { Dialog, DialogContent, DialogTitle } from "../../overlays/Dialog";
import { homeAppsClass } from "./AppTile";
import { PlaceChip } from "./HomeSection";

/** One category of app a launcher can narrow to, such as Design or Games. */
export interface AppLauncherCategory {
  id: string;
  name: string;
}

/**
 * The apps of a Space in one launcher over the window, as macOS's Applications in Spotlight: a
 * large search on top, then, with `categories`, one row of the categories of app as chips under
 * it (Design, Media, Games…), then every app as an AppTile in one grid that scrolls, however many
 * there are. Pressing a category narrows the grid to it (`onCategoryChange`) and pressing it again
 * shows every app; the row scrolls sideways rather than wrap. Typing narrows the tiles too, and
 * Enter opens the first (`onSubmit`); Escape or a click outside closes it. The caller filters,
 * sorts and leaves out a category with nothing in it; the launcher lays it out. The Spaces
 * switcher is the same launcher with `label="Spaces"`, holding SpaceTiles and no categories.
 */
export function AppLauncher(props: {
  open: boolean;
  onOpenChange(open: boolean): void;
  query: string;
  onQueryChange(query: string): void;
  /** Enter in the search: open the first app that matches. */
  onSubmit?(): void;
  /** The tiles: AppTiles, then an AddAppTile for someone who may add apps. */
  children: ReactNode;
  /** The categories to narrow to, as chips under the search; shown only with two or more. */
  categories?: AppLauncherCategory[];
  /** The category the grid is narrowed to, or none for every app. */
  category?: string;
  onCategoryChange?(category: string | undefined): void;
  /** Nothing matches the search. */
  empty?: boolean;
  /** What it launches: its title and the search's placeholder ("Apps", "Spaces"). */
  label?: string;
  /** The line shown when nothing matches ("No apps match"). */
  emptyLabel?: string;
}) {
  const label = props.label ?? "Apps";
  const categories = props.categories ?? [];
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        size="xl"
        layout="scroll"
        placement="top"
        hideClose
        className="gap-0 p-0"
      >
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-charcoal-border px-5">
          <Text bare tone="muted" className="inline-flex">
            <Search aria-hidden="true" />
          </Text>
          <input
            autoFocus
            type="text"
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder={label}
            value={props.query}
            onChange={(event) => props.onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing)
                return;
              event.preventDefault();
              props.onSubmit?.();
            }}
            className="min-w-0 flex-1 bg-transparent text-title text-cream-bright outline-none placeholder:text-cream-muted"
          />
        </div>
        {categories.length > 1 ? (
          <div className="shrink-0 border-b border-charcoal-border px-5 py-3">
            <SidewaysScroll
              fade
              role="group"
              aria-label="Categories"
              className="gap-2"
            >
              {categories.map((one) => {
                const pressed = one.id === props.category;
                return (
                  <PlaceChip
                    key={one.id}
                    label={one.name}
                    pressed={pressed}
                    className="shrink-0"
                    onClick={() =>
                      props.onCategoryChange?.(pressed ? undefined : one.id)
                    }
                  />
                );
              })}
            </SidewaysScroll>
          </div>
        ) : null}
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-5",
            "@container",
          )}
        >
          {props.empty ? (
            <Text
              as="p"
              size="control"
              tone="muted"
              className="px-1 py-10 text-center"
            >
              {props.emptyLabel ?? "No apps match"}
            </Text>
          ) : (
            <div className={homeAppsClass}>{props.children}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
