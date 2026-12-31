import { useTouch } from "../lib/FormFactor";
import { Search } from "lucide-react";
import { Button, type ButtonProps } from "../controls/Button";
import { Kbd } from "../display/Kbd";
import { Text } from "../display/Text";
import { SidewaysScroll } from "../layout/SidewaysScroll";
import { DropdownMenu, DropdownMenuContent } from "./DropdownMenu";
import { MenuCheckItem, type MenuIcon } from "./MenuItem";
import { MenuTrigger } from "./MenuTrigger";

export interface CommandPaletteScopeOption {
  id: string;
  label: string;
  prefix?: string;
  icon: MenuIcon;
}

/**
 * Single-bar search scope picker on the left of the palette input. When nothing is checked it
 * shows the search icon and searches everything; picking a scope (or typing its trigger key)
 * switches the trigger to that scope's icon and label. Checking the active item clears it.
 */
export function CommandPaletteScopeMenu({
  items,
  current,
  open,
  onOpenChange,
  onSelect,
  onCloseFocus,
}: {
  items: readonly CommandPaletteScopeOption[];
  current: string | null;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  onSelect(id: string | null): void;
  onCloseFocus?(): void;
}) {
  const active = current ? items.find((item) => item.id === current) ?? null : null;
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      {active ? (
        <MenuTrigger
          label="Filter search"
          icon={active.icon}
          value={active.label}
          variant="secondary"
          size="sm"
          fit
          className="ml-2.5 shrink-0"
        />
      ) : (
        <MenuTrigger
          label="Filter search"
          icon={Search}
          iconOnly
          chevron
          variant="quiet"
          size="sm"
          className="ml-2.5 shrink-0"
        />
      )}
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        width="sm"
        onCloseAutoFocus={(event) => {
          if (!onCloseFocus) return;
          event.preventDefault();
          onCloseFocus();
        }}
      >
        {items.map((item) => (
          <MenuCheckItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            shortcut={item.prefix}
            checked={current === item.id}
            closeOnSelect
            onCheckedChange={(checked) => onSelect(checked ? item.id : null)}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Inline search glyph with the same sizing and tone as a palette result. */
export function CommandPaletteLens() {
  return (
    <Text as="span" tone="muted" bare className="ml-4 shrink-0">
      <Search className="size-(--ui-icon)" aria-hidden />
    </Text>
  );
}

/** Prefix filters stay in a single scrollable row and retain input focus when clicked. */
export function CommandPaletteScopes({
  items,
  current,
  onSelect,
}: {
  items: readonly { prefix: string; label: string }[];
  current: string | null;
  onSelect(prefix: string): void;
}) {
  const touch = useTouch();
  return (
    <SidewaysScroll
      role="group"
      aria-label="Search filters"
      className={touch ? "shrink-0 px-3" : "shrink-0 px-3 py-1.5"}
    >
      <div
        className={
          touch
            ? "flex min-w-full items-center justify-between"
            : "flex items-center gap-1"
        }
      >
        {items.map(({ prefix, label }) => (
          <Button
            key={prefix}
            size="sm"
            variant={!touch && current === prefix ? "secondary" : "quiet"}
            aria-label={label}
            aria-pressed={current === prefix}
            className={
              touch
                ? "min-h-10 shrink-0 rounded-none px-1 text-caption aria-pressed:bg-transparent aria-pressed:text-cream-bright aria-pressed:shadow-[inset_0_-2px_currentColor]"
                : "shrink-0"
            }
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(prefix)}
          >
            {!touch && <Kbd size="micro">{prefix}</Kbd>}
            {label}
          </Button>
        ))}
      </div>
    </SidewaysScroll>
  );
}

/** Quick app destinations above recent results, separate from the command list's arrow navigation. */
export function CommandPaletteDestinations({
  items,
  onSelect,
}: {
  items: readonly { id: string; label: string; icon: ButtonProps["icon"] }[];
  onSelect(id: string): void;
}) {
  const touch = useTouch();
  return (
    <div role="group" aria-label="Apps" className="@container/palette">
      <div
        className={
          touch
            ? "grid grid-cols-4 gap-1 px-1 pt-1"
            : "grid grid-cols-2 gap-1 px-1 pb-1 @lg/palette:grid-cols-4"
        }
      >
        {items.map((item) => (
          <Button
            key={item.id}
            icon={item.icon}
            fill
            variant={touch ? "quiet" : "secondary"}
            className={
              touch
                ? "h-16 min-w-0 flex-col justify-center gap-1.5 rounded-xl bg-cream/5 px-0 text-cream [&_svg]:size-5"
                : "min-w-0 justify-start"
            }
            onClick={() => onSelect(item.id)}
          >
            <Text size={touch ? "caption" : "control"} className="min-w-0">
              {item.label}
            </Text>
          </Button>
        ))}
      </div>
    </div>
  );
}
