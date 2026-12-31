import { Fragment, } from "react";
import {
  ArrowUpDown,
  ListFilter,
  RotateCcw,
} from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { Badge } from "../display/Badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import {
  MenuCheckItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  type MenuIcon,
} from "../overlays/MenuItem";

export type CollectionFilterOption = {
  value: string;
  label: string;
  /**
   * The row's 18px icon. In a group of one pick, the group's icon stands in when left out (and drops
   * where it would repeat down the list); in a group of several picks, a row without one is text
   * alone, so a list of like things (categories, tags) never repeats one glyph.
   */
  icon?: MenuIcon;
};

export type CollectionFilterGroup = {
  label: string;
  /** Shows the group as a submenu row instead of a labelled section. */
  submenu?: boolean;
  kind?: "filter" | "sort";
  /** The group's icon: its submenu row's, and its options' when they have none of their own. */
  icon?: MenuIcon;
  defaultValue?: string;
  value: string;
  options: CollectionFilterOption[];
  onChange: (value: string) => void;
  /**
   * Makes the group several picks at once (tags, kinds): the picked options' values, each row
   * marked with radio bullets while picked; `onToggle` turns one on or off. `value` and `onChange` are then unused.
   */
  picked?: string[];
  onToggle?: (value: string, on: boolean) => void;
};

/** Every row starts with an icon; a group without its own uses the one for its kind. */
function groupIcon(group: CollectionFilterGroup): MenuIcon {
  return group.icon ?? (group.kind === "sort" ? ArrowUpDown : ListFilter);
}

/**
 * The one filter trigger for a collection: an icon button with a count of the filters that
 * narrow the list (sorting doesn't count), opening a menu whose picks are marked with radio bullets.
 */
export function CollectionFilterMenu({
  label,
  groups,
  active,
  onReset,
  shortcut,
  disabled = false,
  open,
  onOpenChange,
}: {
  label: string;
  groups: CollectionFilterGroup[];
  active: boolean;
  onReset: () => void;
  /** The key that opens it, for its tooltip. */
  shortcut?: string;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const filterCount = groups.filter((group) =>
    group.picked
      ? group.picked.length > 0
      : group.kind !== "sort" &&
        group.value !== (group.defaultValue ?? group.options[0]?.value),
  ).length;
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <IconButton
          label={label}
          shortcut={shortcut}
          disabled={disabled}
          className="relative"
          data-active={active || undefined}
          aria-description={`${filterCount} active filters`}
        >
          <ListFilter />
          {filterCount > 0 && (
            <Badge
              variant="count"
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1"
            >
              {filterCount}
            </Badge>
          )}
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {groups.map((group, index) => (
          <Fragment key={group.label}>
            {index > 0 && <MenuSeparator />}
            {group.submenu || groups.length > 1 ? (
              <MenuSubmenu icon={groupIcon(group)} label={group.label}>
                <FilterOptions group={group} />
              </MenuSubmenu>
            ) : (
              <FilterOptions group={group} />
            )}
          </Fragment>
        ))}
        <MenuSeparator />
        <MenuItem
          icon={RotateCcw}
          label="Reset filters"
          disabled={!active}
          onSelect={onReset}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FilterOptions({ group }: { group: CollectionFilterGroup }) {
  const fallback = groupIcon(group);
  if (group.picked) {
    const picked = group.picked;
    return (
      <>
        {group.options.map((option) => (
          <MenuCheckItem
            key={option.value}
            icon={option.icon}
            label={option.label}
            checked={picked.includes(option.value)}
            onCheckedChange={(on) => group.onToggle?.(option.value, on)}
          />
        ))}
      </>
    );
  }
  return (
    <MenuRadioGroup
      aria-label={group.label}
      value={group.value}
      onValueChange={group.onChange}
    >
      {group.options.map((option) => (
        <MenuRadioItem
          key={option.value}
          icon={option.icon ?? fallback}
          value={option.value}
          label={option.label}
        />
      ))}
    </MenuRadioGroup>
  );
}
