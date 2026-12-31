import { useState } from "react";
import { SearchField } from "../controls/SearchField";
import { Kbd } from "../display/Kbd";
import { ListRow } from "../display/ListRow";
import { Text } from "../display/Text";
import { RowGroupSection, RowGroupStack } from "../layout/RowGroup";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "./Dialog";

export interface ShortcutsDialogGroup {
  title: string;
  /** Each thing a key does, with every way to press it ("⌘F", "G then I"). */
  items: readonly { label: string; keys: readonly string[] }[];
}

/**
 * Every shortcut of one page, in groups, with a search over them. A page opens it with `?`.
 *
 * ```tsx
 * <ShortcutsDialog onClose={close} groups={[
 *   { title: "General", items: [{ label: "Go to today", keys: ["T"] }] },
 * ]} />
 * ```
 */
export function ShortcutsDialog({
  groups,
  onClose,
}: {
  groups: readonly ShortcutsDialogGroup[];
  onClose(): void;
}) {
  const [query, setQuery] = useState("");
  const text = query.trim().toLowerCase();
  const shown = groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !text ||
          item.label.toLowerCase().includes(text) ||
          group.title.toLowerCase().includes(text),
      ),
    }))
    .filter((group) => group.items.length);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent size="lg" layout="scroll" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 content-start gap-4">
          <SearchField
            aria-label="Search shortcuts"
            placeholder="Search shortcuts"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
          {shown.length ? (
            <RowGroupStack>
              {shown.map((group) => (
                <RowGroupSection key={group.title} title={group.title}>
                  {group.items.map((item) => (
                    <ListRow
                      key={item.label}
                      label={item.label}
                      trailing={
                        <span className="flex items-center gap-1">
                          {item.keys.map((key) => (
                            <Kbd key={key}>{key}</Kbd>
                          ))}
                        </span>
                      }
                    />
                  ))}
                </RowGroupSection>
              ))}
            </RowGroupStack>
          ) : (
            <Text size="meta" tone="muted">{`Nothing matches “${query.trim()}”`}</Text>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
