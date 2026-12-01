import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { cn } from "../../class_names";
import { Text } from "../../display/Text";
import { SectionHeading } from "../../layout/SectionHeading";
import { Dialog, DialogContent, DialogTitle } from "../../overlays/Dialog";
import { homeAppsClass } from "./AppTile";

/**
 * One category of a `grouped` AppLauncher, such as Design or Games: its `SectionHeading` (the
 * category's name and how many apps it holds), then its AppTiles in the launcher's grid.
 * Categories stack one under another, never switched between by a row of chips. Without a
 * `title` it is the grid alone, for what ends the launcher (an AddAppTile) after the categories.
 */
export function AppLauncherSection(props: {
  title?: string;
  /** How many apps it holds, after its name. */
  count?: number;
  /** Its AppTiles. */
  children: ReactNode;
}) {
  return (
    <section className="grid gap-1">
      {props.title ? (
        <SectionHeading title={props.title} count={props.count} as="h3" />
      ) : null}
      <div className={homeAppsClass}>{props.children}</div>
    </section>
  );
}

/**
 * The apps of a Space in one launcher over the window, as macOS's Applications in Spotlight: a
 * large search on top, then every app as an AppTile in a grid that scrolls, however many a Space
 * adds. With `grouped` its children are `AppLauncherSection`s instead, one per category of app
 * (Design, Media, Games…), each under its heading and stacked one under another. Typing narrows
 * the tiles and Enter opens the first (`onSubmit`); Escape or a click outside closes it. The
 * caller filters and leaves out a category with nothing in it; the launcher lays it out. The
 * Spaces switcher is the same launcher with `label="Spaces"`, holding SpaceTiles.
 */
export function AppLauncher(props: {
  open: boolean;
  onOpenChange(open: boolean): void;
  query: string;
  onQueryChange(query: string): void;
  /** Enter in the search: open the first app that matches. */
  onSubmit?(): void;
  /**
   * The tiles: AppTiles, then an AddAppTile for someone who may add apps. With `grouped`,
   * AppLauncherSections holding them.
   */
  children: ReactNode;
  /** The children are AppLauncherSections, one per category, rather than tiles. */
  grouped?: boolean;
  /** Nothing matches the search. */
  empty?: boolean;
  /** What it launches: its title and the search's placeholder ("Apps", "Spaces"). */
  label?: string;
  /** The line shown when nothing matches ("No apps match"). */
  emptyLabel?: string;
}) {
  const label = props.label ?? "Apps";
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
          ) : props.grouped ? (
            <div className="grid gap-5">{props.children}</div>
          ) : (
            <div className={homeAppsClass}>{props.children}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
