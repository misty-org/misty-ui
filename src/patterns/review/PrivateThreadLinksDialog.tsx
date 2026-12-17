// T3 Code 3230a8a3 IssueThreadLinks, PullRequestThreadLinks and
// ThreadLinkPicker. MIT © 2026 T3 Tools Inc. See NOTICE.
import { useState } from "react";
import { Link2, Link2Off, SquareArrowOutUpRight } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";

type Row = { id: string; label: string; detail: string };
export function PrivateThreadLinksDialog({
  title,
  linked,
  available,
  busy,
  failed,
  onClose,
  onReload,
  onAction,
}: {
  title: string;
  linked: readonly Row[];
  available?: readonly Row[];
  busy: boolean;
  failed: boolean;
  onClose(): void;
  onReload(): void;
  onAction(value: { kind: "link" | "open" | "unlink"; id: string }): void;
}) {
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const candidates = available?.filter((row) =>
    (row.label + " " + row.detail).toLowerCase().includes(query),
  );
  function row(item: Row, connected: boolean) {
    const name = item.label + " in " + item.detail;
    return (
      <div className="flex min-w-0 items-center gap-2 py-1" key={item.id}>
        <div className="grid min-w-0 flex-1">
          <Text size="control" full>
            {item.label}
          </Text>
          <Text size="meta" tone="muted" full>
            {item.detail}
          </Text>
        </div>
        {connected ? (
          <>
            <Button
              size="sm"
              variant="quiet"
              icon={SquareArrowOutUpRight}
              disabled={busy}
              aria-label={"Open " + name}
              onClick={() => onAction({ kind: "open", id: item.id })}
            >
              Open
            </Button>
            <IconButton
              size="sm"
              label={"Unlink " + name}
              disabled={busy}
              onClick={() => onAction({ kind: "unlink", id: item.id })}
            >
              <Link2Off />
            </IconButton>
          </>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            icon={Link2}
            aria-label={"Link " + name}
            disabled={busy}
            onClick={() => onAction({ kind: "link", id: item.id })}
          >
            Link
          </Button>
        )}
      </div>
    );
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Links are private to your profile on this device. Linking never
            sends a message or starts an agent.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-w-0 flex-col gap-3">
          {failed ? (
            <Text tone="danger" role="alert" wrap>
              Couldn’t verify these private links. Check your access and try
              again.
            </Text>
          ) : (
            <>
              {busy && (
                <Text role="status" tone="muted">
                  Checking private links…
                </Text>
              )}
              {linked.length ? (
                <div role="group" aria-label="Linked">
                  {linked.map((item) => row(item, true))}
                </div>
              ) : (
                !busy && (
                  <Text wrap size="control" tone="muted">
                    {available
                      ? "No private threads linked yet."
                      : "Link this thread from an issue or pull request in this project."}
                  </Text>
                )
              )}
              {candidates && available?.length ? (
                <div className="grid min-w-0 gap-1">
                  <SearchField
                    aria-label="Find a private thread"
                    placeholder="Find a private thread"
                    value={filter}
                    onChange={(event) =>
                      setFilter(event.target.value.slice(0, 512))
                    }
                  />
                  {candidates.length ? (
                    candidates.map((item) => row(item, false))
                  ) : (
                    <Text tone="muted" size="control">
                      No matching threads.
                    </Text>
                  )}
                </div>
              ) : available && !busy && !linked.length ? (
                <Text size="control" wrap>
                  Open a private agent thread in this project to link it here.
                </Text>
              ) : null}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={onReload} disabled={busy}>
            {failed ? "Try again" : "Refresh"}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
