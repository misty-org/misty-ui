// Adapted from Orca pr-reviewers-panel, pr-reviewer-display and
// use-gitlab-review-actions. MIT, Copyright (c) 2026 Lovecast Inc., see NOTICE.
// T3 Code PullRequestReviewerPicker and pullRequestReviewers (3230a8a3).
// MIT, Copyright (c) 2026 T3 Tools Inc., see NOTICE.
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { UserRoundPlus } from "lucide-react";
import { Button } from "../../controls/Button";
import { FieldError } from "../../controls/Field";
import { Text } from "../../display/Text";
import { notify } from "../../feedback/Notices";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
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

export type ReviewerPerson = { id: number; login: string };
export type ReviewerPage = {
  viewer: ReviewerPerson | null;
  requested: ReviewerPerson[];
  candidates: ReviewerPerson[];
  hasMore: boolean;
  /** Absent on GitLab and on hosts without GitHub team support. */
  teamsAvailable?: boolean;
};
export type ReviewerChange = {
  viewer: ReviewerPerson;
  expected: ReviewerPerson[];
  person: ReviewerPerson;
  page: number;
  action: "request" | "remove";
};
export type ReviewerSource = {
  key: string;
  number: number;
  provider: "GitHub" | "GitLab";
  project: string;
  author: string;
  revision: string;
  current(): boolean;
  onInvalidate(clear: () => void): () => void;
  read(page: number): Promise<ReviewerPage>;
  change(update: ReviewerChange): Promise<void>;
};
type Option = { person: ReviewerPerson; page: number };
type Catalog = Omit<ReviewerPage, "candidates"> & {
  page: number;
  candidates: Option[];
};
const loginKey = (s: string) => s.trim().replace(/^@/, "").toLowerCase();
const isTeam = (person: ReviewerPerson) => person.login.includes("/");

// GitHub assigns user IDs and team IDs independently.
export function reviewerCandidateKey(person: ReviewerPerson) {
  return (isTeam(person) ? "team:" : "user:") + person.id;
}

function identity(person: ReviewerPerson | null) {
  return person ? JSON.stringify([person.id, loginKey(person.login)]) : "";
}

// Orca normalizes @logins and excludes duplicates, the author and existing
// requests. Only the inspected provider IDs can reach the confirmation step.
function combine(
  source: ReviewerSource,
  page: number,
  result: ReviewerPage,
  previous?: Catalog,
): Catalog {
  const { viewer, requested, hasMore } = result;
  if (
    previous &&
    (identity(previous.viewer) !== identity(viewer) ||
      JSON.stringify(previous.requested.map(identity).sort()) !==
        JSON.stringify(requested.map(identity).sort()))
  )
    throw Error("Reviewer list changed");
  const seen = new Set([loginKey(source.author)]);
  const ids = new Set<string>();
  const teamsAvailable =
    previous?.teamsAvailable === false ? false : result.teamsAvailable;
  const candidates: Option[] = [];
  for (const person of requested) {
    seen.add(loginKey(person.login));
    ids.add(reviewerCandidateKey(person));
  }
  for (const row of [
    ...(previous?.candidates ?? []),
    ...result.candidates.map((person) => ({ person, page })),
  ]) {
    const key = loginKey(row.person.login);
    const id = reviewerCandidateKey(row.person);
    if (isTeam(row.person) && (source.provider !== "GitHub" || !teamsAvailable))
      continue;
    if (!key || seen.has(key) || ids.has(id)) continue;
    seen.add(key);
    ids.add(id);
    candidates.push(row);
  }
  return { viewer, requested, candidates, hasMore, page, teamsAvailable };
}

function ReviewerDialog({
  source: incoming,
  trigger,
  onClose,
  onRefresh,
}: {
  source: ReviewerSource;
  trigger: HTMLButtonElement;
  onClose(): void;
  onRefresh(): void;
}) {
  // A parent re-render can create a fresh source for the same PR. Bind all
  // reads and the confirmation to this dialog's verified candidate pages.
  const [source] = useState(incoming);
  const alive = useRef(false);
  const fetching = useRef(false);
  const writing = useRef(false);
  const [catalog, setCatalog] = useState<Catalog>();
  const [choice, select] = useState<ReviewerChange>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const visible = () =>
    alive.current && incoming.key === source.key && source.current();
  const read = async (previous?: Catalog) => {
    if (fetching.current || writing.current || !visible()) return;
    const page = (previous?.page ?? 0) + 1;
    if (page > 100) return;
    fetching.current = true;
    setError(false);
    setBusy(true);
    try {
      const result = await source.read(page);
      if (visible()) setCatalog(combine(source, page, result, previous));
    } catch {
      if (visible()) {
        setCatalog(undefined);
        setError(true);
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
    // The dialog is keyed to the exact review. Keep the original owner.
  }, [source, onClose]);
  useEffect(() => {
    void initial.current();
  }, []);
  const choose = (
    action: ReviewerChange["action"],
    person: ReviewerPerson,
    page: number,
  ) => {
    if (!catalog?.viewer || busy || !visible()) return;
    select({
      action,
      person,
      page,
      expected: catalog.requested,
      viewer: catalog.viewer,
    });
  };
  const confirm = async () => {
    if (writing.current || !choice || !visible()) return;
    writing.current = true;
    setBusy(true);
    try {
      await source.change(choice);
      if (visible())
        notify({
          message:
            choice.action === "request"
              ? `Requested a review from @${choice.person.login}.`
              : `Removed the review request for @${choice.person.login}.`,
        });
    } catch {
      if (visible())
        notify({
          tone: "error",
          message:
            "Couldn’t confirm the reviewer change. Check current requests before trying again.",
        });
    } finally {
      // A lost response can follow a successful write. Never replay it.
      if (visible()) {
        onClose();
        onRefresh();
      }
    }
  };
  const remove = choice?.action === "remove";
  const selectedTeam = choice && isTeam(choice.person);
  const q = loginKey(query.slice(0, 2048));
  const match = (person: ReviewerPerson) => loginKey(person.login).includes(q);
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !writing.current) onClose();
      }}
    >
      <DialogContent
        size="sm"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (
            source.current() &&
            trigger.isConnected &&
            document.activeElement === document.body
          )
            trigger.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {choice
              ? remove
                ? "Remove review request?"
                : "Request review?"
              : "Reviewers"}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Text tone="muted" size="meta" full>
            {source.provider} / {source.project}
            {source.provider === "GitHub" ? "#" : "!"}
            {source.number} / {source.revision.slice(0, 8)}
          </Text>
          {choice ? (
            <Text wrap className="break-words">
              {selectedTeam
                ? remove
                  ? `Remove the review request for team @${choice.person.login} using @${choice.viewer.login}?`
                  : `Request a review from team @${choice.person.login} using @${choice.viewer.login}? GitHub may notify team members.`
                : remove
                  ? `Remove @${choice.person.login} as a requested reviewer using @${choice.viewer.login}?`
                  : `Request a review from @${choice.person.login} using @${choice.viewer.login}? The provider may notify them.`}
            </Text>
          ) : error ? (
            <FieldError message="Couldn’t load the current reviewers. Refresh the pull request and try again." />
          ) : !catalog ? (
            <PaneLoading inline label="Loading reviewers" />
          ) : (
            <>
              {!catalog.viewer && (
                <Text tone="muted" size="meta" wrap>
                  Sign in to the provider to manage review requests.
                </Text>
              )}
              {source.provider === "GitHub" &&
                catalog.teamsAvailable === false && (
                  <Text tone="muted" size="meta" wrap>
                    GitHub couldn’t list teams for this repository. Existing
                    team requests are still shown.
                  </Text>
                )}
              <Command label="Find reviewer" shouldFilter={false}>
                <CommandInput
                  autoFocus
                  aria-label="Find reviewer"
                  placeholder={
                    catalog.teamsAvailable
                      ? "Find a person or team"
                      : "Find reviewer by username"
                  }
                  maxLength={2048}
                  value={query}
                  onValueChange={setQuery}
                />
                <CommandList>
                  <CommandEmpty>
                    No matching reviewers on loaded pages.
                  </CommandEmpty>
                  <CommandGroup heading="Requested">
                    {catalog.requested.filter(match).map((person) => (
                      <CommandItem
                        key={reviewerCandidateKey(person)}
                        value={"remove:" + reviewerCandidateKey(person)}
                        label={"@" + person.login}
                        description={isTeam(person) ? "Team" : undefined}
                        shortcut="Remove"
                        disabled={!catalog.viewer || busy}
                        onSelect={() => choose("remove", person, 1)}
                      />
                    ))}
                  </CommandGroup>
                  <CommandGroup heading="Request review">
                    {catalog.candidates
                      .filter(({ person }) => match(person))
                      .map(({ person, page }) => (
                        <CommandItem
                          key={reviewerCandidateKey(person)}
                          value={"request:" + reviewerCandidateKey(person)}
                          label={"@" + person.login}
                          description={isTeam(person) ? "Team" : undefined}
                          disabled={!catalog.viewer || busy}
                          onSelect={() => choose("request", person, page)}
                        />
                      ))}
                  </CommandGroup>
                </CommandList>
              </Command>
              {catalog.hasMore && catalog.page >= 100 && (
                <Text size="meta" tone="muted">
                  More members are available on {source.provider}.
                </Text>
              )}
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
            variant="quiet"
            key={choice ? "back" : "close"}
            autoFocus={!!choice}
            disabled={!!choice && busy}
            onClick={() => (choice ? select(undefined) : onClose())}
          >
            {choice ? "Back" : "Close"}
          </Button>
          {error && <Button onClick={() => void read()}>Try again</Button>}
          {choice && (
            <Button
              variant={remove ? "danger" : "primary"}
              disabled={busy}
              onClick={() => void confirm()}
            >
              {remove ? "Remove request" : "Request review"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PullRequestReviewers({
  source,
  onRefresh,
  onActive,
  triggerRef,
}: {
  source: ReviewerSource;
  onRefresh(): void;
  onActive(active: boolean): void;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!trigger) return;
    onActive(true);
    return () => onActive(false);
  }, [onActive, trigger]);
  return (
    <>
      <Text size="meta" tone="muted">
        Reviewers
      </Text>
      <div className="flex min-w-0">
        <Button
          variant="quiet"
          ref={triggerRef}
          icon={UserRoundPlus}
          onClick={(event) => {
            if (source.current()) setTrigger(event.currentTarget);
          }}
        >
          Manage reviewers
        </Button>
      </div>
      {trigger && (
        <ReviewerDialog
          key={source.key}
          source={source}
          trigger={trigger}
          onClose={() => setTrigger(null)}
          onRefresh={onRefresh}
        />
      )}
    </>
  );
}
