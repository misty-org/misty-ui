// T3 Code RecentThreadSwitcher.tsx at 3230a8a3 (MIT © 2026 T3 Tools Inc.).
import { useLayoutEffect, useRef } from "react";
import { MessageSquare } from "lucide-react";
import { ListRow } from "../display/ListRow";
import {
  Dialog,
  DialogBody,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
} from "../overlays/Dialog";

export function RecentThreadSwitcher({
  rows,
  highlight,
  onChoose,
  onCancel,
}: {
  rows: readonly {
    id: string;
    title: string;
    working: boolean;
    unread: boolean;
    current: boolean;
  }[];
  highlight: number;
  onChoose(index: number): void;
  onCancel(): void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const selected = root.current?.children[highlight];
    selected?.scrollIntoView?.({ block: "nearest" });
  }, [highlight]);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent
        size="sm"
        layout="scroll"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          root.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Recent threads</DialogTitle>
          <DialogDescription>
            Release Control to switch. Escape cancels.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div
            ref={root}
            tabIndex={-1}
            data-recent-threads=""
            className="grid gap-1 outline-none"
          >
            {rows.map((row, i) => (
              <ListRow
                key={row.id}
                label={row.title}
                leading={MessageSquare}
                description={row.current ? "Current thread" : undefined}
                aria-current={i === highlight ? "true" : undefined}
                selected={i === highlight}
                state={
                  row.working
                    ? { kind: "working", label: "Working" }
                    : row.unread
                      ? { kind: "results", label: "Unread" }
                      : undefined
                }
                onOpen={() => onChoose(i)}
              />
            ))}
          </div>
          <div role="status" className="sr-only">
            {rows[highlight]?.title}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
