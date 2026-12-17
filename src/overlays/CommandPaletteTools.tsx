// Adapted from Orca's worktree-jump palette surface. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Search } from "lucide-react";
import { Button, type ButtonProps } from "../controls/Button";
import { Kbd } from "../display/Kbd";
import { Text } from "../display/Text";
import { SidewaysScroll } from "../layout/SidewaysScroll";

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
  return (
    <SidewaysScroll
      role="group"
      aria-label="Search filters"
      className="shrink-0 px-3 py-1.5"
    >
      <div className="flex items-center gap-1">
        {items.map(({ prefix, label }) => (
          <Button
            key={prefix}
            size="sm"
            variant={current === prefix ? "secondary" : "quiet"}
            aria-label={label}
            aria-pressed={current === prefix}
            className="shrink-0"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(prefix)}
          >
            <Kbd size="micro">{prefix}</Kbd>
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
  return (
    <div role="group" aria-label="Apps" className="@container/palette">
      <div className="grid grid-cols-2 gap-1 px-1 pb-1 @lg/palette:grid-cols-4">
        {items.map((item) => (
          <Button
            key={item.id}
            icon={item.icon}
            variant="secondary"
            className="min-w-0 justify-start"
            onClick={() => onSelect(item.id)}
          >
            <Text size="control" className="min-w-0">
              {item.label}
            </Text>
          </Button>
        ))}
      </div>
    </div>
  );
}
