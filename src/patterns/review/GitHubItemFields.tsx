// Adapted from Orca's gh-edit-section-labels, gh-edit-section-assignees
// and gh-edit-section-top-columns (MIT © 2026 Lovecast Inc.). Each toggle
// prepares one change and only explicit confirmation sends it to the selected provider.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pencil, Tags, UserRoundPlus } from "lucide-react";
import type {
  IssueReactionPage,
  ReviewReactionAction,
} from "./CommentReactions";
import type { GithubCommentChange } from "./GithubCommentEditor";
import { GitHubItemEditor } from "./GitHubItemEditor";
import type { GitHubItemDetails, GitHubItemUpdate } from "./github_item_edits";
export type { GitHubItemDetails, GitHubItemUpdate } from "./github_item_edits";
import { Button } from "../../controls/Button";
import { FieldError } from "../../controls/Field";
import { Text } from "../../display/Text";
import { notify } from "../../feedback/Notices";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../overlays/Command";

export type ItemField = "labels" | "assignees";
export type FieldEntry = { id: number; name: string };
export interface ItemFieldPage {
  viewer: FieldEntry;
  selected: FieldEntry[];
  revision: string;
  candidates: FieldEntry[];
  hasMore: boolean;
}
export interface ItemFieldChange {
  viewer: FieldEntry;
  field: ItemField;
  revision: string;
  page: number;
  action: "add" | "remove";
  expected: FieldEntry[];
  value: FieldEntry;
}
export interface ItemFieldSource {
  key: string;
  item: string;
  state: "open" | "closed";
  kind: "issue" | "pr";
  provider: "GitLab" | "GitHub";
  changeComment?(change: GithubCommentChange): Promise<void>;
  reactions?(): Promise<IssueReactionPage>;
  react?(change: ReviewReactionAction): Promise<void>;
  details(duplicate?: number): Promise<GitHubItemDetails>;
  update(change: GitHubItemUpdate): Promise<void>;
  current(): boolean;
  onInvalidate(clear: () => void): () => void;
  read(field: ItemField, page: number): Promise<ItemFieldPage>;
  change(change: ItemFieldChange): Promise<void>;
}

type Catalog = Omit<ItemFieldPage, "candidates"> & {
  page: number;
  candidates: { value: FieldEntry; page: number }[];
};
function extend(
  page: number,
  result: ItemFieldPage,
  previous?: Catalog,
): Catalog {
  const { viewer, revision, selected, hasMore } = result;
  if (
    previous &&
    JSON.stringify([viewer, revision, selected]) !==
      JSON.stringify([previous.viewer, previous.revision, previous.selected])
  )
    throw Error("Item changed");
  const seen = new Set(selected.map((item) => item.id));
  const names = new Set(selected.map((item) => item.name.toLowerCase()));
  const candidates = [];
  for (const row of [
    ...(previous?.candidates ?? []),
    ...result.candidates.map((value) => ({ page, value })),
  ]) {
    const name = row.value.name.toLowerCase();
    if (seen.has(row.value.id) || names.has(name)) continue;
    seen.add(row.value.id);
    names.add(name);
    candidates.push(row);
  }
  return { viewer, revision, selected, hasMore, page, candidates };
}

function FieldDialog({
  source,
  field,
  trigger,
  onClose,
  onRefresh,
}: {
  source: ItemFieldSource;
  field: ItemField;
  trigger: HTMLButtonElement;
  onClose(): void;
  onRefresh(): void;
}) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [choice, select] = useState<ItemFieldChange>();
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const alive = useRef(false);
  const fetching = useRef(false);
  const sending = useRef(false);
  const visible = () => alive.current && source.current();
  const read = async (previous?: Catalog) => {
    if (!visible() || fetching.current || sending.current) return;
    const page = (previous?.page ?? 0) + 1;
    if (page > 100) return;
    setFailed(false);
    fetching.current = true;
    setBusy(true);
    try {
      const loaded = await source.read(field, page);
      if (visible()) setCatalog(extend(page, loaded, previous));
    } catch {
      if (visible()) {
        setCatalog(undefined);
        setFailed(true);
      }
    } finally {
      fetching.current = false;
      if (visible()) setBusy(false);
    }
  };
  const initial = useRef(read);
  useLayoutEffect(() => {
    alive.current = true;
    const detach = source.onInvalidate(() => {
      alive.current = false;
      onClose();
    });
    return () => {
      alive.current = false;
      detach();
    };
  }, [source, onClose]);
  useEffect(() => {
    void initial.current();
  }, []);
  const choose = (
    value: FieldEntry,
    page: number,
    action: ItemFieldChange["action"],
  ) => {
    if (!catalog || busy || sending.current || !visible()) return;
    select({
      viewer: catalog.viewer,
      revision: catalog.revision,
      expected: catalog.selected,
      action,
      field,
      value,
      page,
    });
  };
  const confirm = async () => {
    if (!choice || sending.current || busy || !visible()) return;
    sending.current = true;
    setBusy(true);
    try {
      await source.change(choice);
      if (visible())
        notify({ message: "Updated " + field + " on " + source.item + "." });
    } catch {
      if (visible())
        notify({
          tone: "error",
          message:
            "Couldn’t confirm this change. Check the current " +
            field +
            " before trying again.",
        });
    } finally {
      if (visible()) {
        onClose();
        onRefresh();
      }
    }
  };
  const people = field === "assignees";
  const name = (value: FieldEntry) => (people ? "@" + value.name : value.name);
  const term = query.trim().slice(0, 256).toLowerCase();
  const match = (value: FieldEntry) => name(value).toLowerCase().includes(term);
  const remove = choice?.action === "remove";
  const action = people
    ? remove
      ? "Unassign"
      : "Assign"
    : remove
      ? "Remove label"
      : "Add label";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !sending.current) onClose();
      }}
    >
      <DialogContent
        size="md"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (source.current() && trigger.isConnected) trigger.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{choice ? action : "Edit " + field}</DialogTitle>
          <DialogDescription>{source.item}</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-w-0 flex-col gap-2">
          {choice ? (
            <Text wrap>
              {action}{" "}
              {people ? name(choice.value) : "“" + name(choice.value) + "”"}{" "}
              using @{choice.viewer.name} on {source.provider}?
              {people ? " " + source.provider + " may notify them." : ""}
            </Text>
          ) : failed ? (
            <FieldError
              message={
                "Couldn’t load current " +
                field +
                ". Refresh and check your " +
                source.provider +
                " access."
              }
            />
          ) : !catalog ? (
            <PaneLoading inline label={"Reading " + field} />
          ) : (
            <>
              <Text tone="muted" size="meta" wrap>
                Signed in to {source.provider} as @{catalog.viewer.name}. Choose
                one change to review.
              </Text>
              <Command label={"Find " + field} shouldFilter={false}>
                <CommandInput
                  aria-label={"Find " + field}
                  placeholder={"Find " + field}
                  value={query}
                  onValueChange={setQuery}
                />
                <CommandList>
                  <CommandEmpty>
                    No matching {field} on loaded pages.
                  </CommandEmpty>
                  <CommandGroup heading="Current">
                    {catalog.selected.filter(match).map((value) => (
                      <CommandItem
                        key={value.id}
                        value={"remove:" + value.id}
                        label={(people ? "Unassign " : "Remove ") + name(value)}
                        disabled={busy}
                        onSelect={() => choose(value, 1, "remove")}
                      />
                    ))}
                  </CommandGroup>
                  <CommandGroup
                    heading={people ? "Assignable people" : "Repository labels"}
                  >
                    {catalog.candidates
                      .filter(({ value }) => match(value))
                      .map(({ value, page }) => (
                        <CommandItem
                          key={value.id}
                          value={"add:" + value.id}
                          label={(people ? "Assign " : "Add ") + name(value)}
                          disabled={busy}
                          onSelect={() => choose(value, page, "add")}
                        />
                      ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          {!choice && catalog?.hasMore && catalog.page < 100 && (
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => void read(catalog)}
            >
              Load more
            </Button>
          )}
          <Button
            key={choice ? "back" : "close"}
            autoFocus={!!choice}
            variant="quiet"
            disabled={!!choice && busy}
            onClick={() => (choice ? select(undefined) : onClose())}
          >
            {choice ? "Back" : "Close"}
          </Button>
          {failed && <Button onClick={() => void read()}>Refresh</Button>}
          {choice && (
            <Button
              variant={remove ? "danger" : "primary"}
              disabled={busy}
              onClick={() => void confirm()}
            >
              {action}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function GitHubItemFields({
  source,
  onRefresh,
  onActive,
  onStatusClose,
}: {
  source: ItemFieldSource;
  onRefresh(): void;
  onActive?(active: boolean): void;
  onStatusClose?(): void;
}) {
  const mr = source.kind === "pr" && source.provider === "GitLab";
  const fields: ItemField[] = mr ? ["labels"] : ["labels", "assignees"];
  const [edit, setEdit] = useState<HTMLButtonElement>();
  const [editing, setEditing] = useState<{
    field: ItemField;
    trigger: HTMLButtonElement;
  }>();
  useLayoutEffect(() => {
    if (!editing && !edit) return;
    onActive?.(true);
    return () => onActive?.(false);
  }, [editing, edit, onActive]);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      <Button
        size="sm"
        variant="quiet"
        icon={Pencil}
        onClick={(e) => {
          if (source.current()) setEdit(e.currentTarget);
        }}
      >
        {mr
          ? "Edit merge request"
          : source.kind === "pr"
            ? "Edit pull request"
            : "Edit issue"}
      </Button>
      {(edit || onStatusClose) && (
        <GitHubItemEditor
          trigger={edit}
          status={!!onStatusClose}
          source={source}
          onClose={onStatusClose ?? (() => setEdit(undefined))}
          onRefresh={onRefresh}
        />
      )}
      {source.state === "open" &&
        fields.map((field) => (
          <Button
            key={field}
            icon={field === "labels" ? Tags : UserRoundPlus}
            size="sm"
            variant="quiet"
            onClick={(e) => {
              if (source.current())
                setEditing({ field, trigger: e.currentTarget });
            }}
          >
            Edit {field}
          </Button>
        ))}
      {editing && (
        <FieldDialog
          {...editing}
          source={source}
          onClose={() => setEditing(undefined)}
          onRefresh={onRefresh}
        />
      )}
    </div>
  );
}
