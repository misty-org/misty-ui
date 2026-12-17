// Adapted from Orca's Linear API key and Jira connect dialogs. MIT, see NOTICE.
import { useRef, useState } from "react";
import {
  ExternalIssueEditor,
  type ExternalIssueActions,
  type ExternalIssueTarget,
} from "./ExternalIssueEditor";
export type {
  ExternalIssueActions,
  ExternalIssueTarget,
  ExternalIssueSnapshot,
  ExternalIssueChange,
} from "./ExternalIssueEditor";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Field, FieldError } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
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

export type ExternalTrackerProvider = "linear" | "jira";
export interface ExternalTrackerIssue {
  id?: string;
  trackerRef: string;
  linked: boolean;
  key: string;
  title: string;
  description?: string | null;
  assignee?: string | null;
  state: string;
  priority?: string | null;
  url: string;
}
export type TrackerToken = {
  accessToken: string;
  siteUrl?: string;
  email?: string;
};
interface Props {
  editor?: ExternalIssueActions;
  provider: ExternalTrackerProvider;
  onProvider(p: ExternalTrackerProvider): void;
  busy?: string;
  account?: string;
  site?: string;
  error?: string;
  issues?: ExternalTrackerIssue[];
  ready: boolean;
  personal: boolean;
  onConnect(input: TrackerToken): void;
  onRefresh(): void;
  onDisconnect(): void;
  onSearch(query: string): void;
  onOpen(issue: ExternalTrackerIssue): void;
  onCreate(issue: ExternalTrackerIssue): void;
  onClose(): void;
}

function ConnectionForm({ provider, busy, onConnect }: Props) {
  const token = useRef<HTMLInputElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const site = useRef<HTMLInputElement>(null);
  const jira = provider === "jira";
  return (
    <form
      autoComplete="off"
      className="grid min-w-0 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !token.current) return;
        const accessToken = token.current.value.trim();
        token.current.value = "";
        const siteUrl = site.current?.value.trim();
        const identity = email.current?.value.trim();
        if (email.current) email.current.value = "";
        if (site.current) site.current.value = "";
        if (accessToken)
          onConnect(
            jira
              ? { accessToken, siteUrl, email: identity || undefined }
              : { accessToken },
          );
      }}
    >
      {jira && (
        <>
          <Field label="Jira Cloud site">
            <Input
              ref={site}
              type="url"
              required
              placeholder="https://your-team.atlassian.net"
              disabled={!!busy}
              maxLength={100}
            />
          </Field>
          <Field label="Atlassian email (leave empty for a scoped token)">
            <Input
              ref={email}
              type="email"
              disabled={!!busy}
              maxLength={254}
              autoComplete="off"
            />
          </Field>
        </>
      )}
      <Field label={jira ? "Jira API token" : "Linear API key"}>
        <Input
          ref={token}
          required
          maxLength={8192}
          type="password"
          autoComplete="off"
          spellCheck={false}
          disabled={!!busy}
        />
      </Field>
      <Text as="div" size="meta" tone="muted" wrap>
        Misty verifies your key with {jira ? "Atlassian" : "Linear"} and stores
        it securely on this device. For search, use a read-only key.
      </Text>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={!!busy}>
          Connect {jira ? "Jira" : "Linear"}
        </Button>
      </div>
    </form>
  );
}

function SearchIssues({
  provider,
  editor,
  site,
  onSearch,
  issues,
  busy,
  onOpen,
  onCreate,
}: Props) {
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<ExternalIssueTarget>();
  return (
    <>
      <form
        className="grid min-w-0 gap-2 @sm/tracker:flex @sm/tracker:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onSearch(query.trim());
        }}
      >
        <SearchField
          containerClassName="min-w-0 flex-1"
          aria-label="Search issues"
          placeholder="Issue key, link or title"
          maxLength={512}
          value={query}
          disabled={!!busy}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" disabled={!!busy}>
          {query.trim()
            ? "Search"
            : provider === "linear"
              ? "Recent issues"
              : "Assigned to me"}
        </Button>
        {editor && (
          <Button
            variant="primary"
            disabled={!!busy}
            onClick={() => setTarget({ kind: "create", key: "" })}
            type="button"
          >
            New issue
          </Button>
        )}
      </form>
      {target && editor && (
        <ExternalIssueEditor
          initial={target}
          provider={provider}
          site={site}
          actions={editor}
          onClose={() => setTarget(undefined)}
          onSuccess={(key) => {
            setTarget(undefined);
            setQuery(key);
            onSearch(key);
          }}
        />
      )}
      {issues && issues.length === 0 && (
        <Text tone="muted" size="meta">
          No matching issues.
        </Text>
      )}
      {issues?.map((issue) => (
        <div
          key={issue.url}
          className="grid min-w-0 gap-1 border-t border-charcoal-border pt-3"
        >
          <Text as="div" weight="medium" wrap>
            {issue.key} · {issue.title}
          </Text>
          <Text as="div" size="meta" tone="muted" wrap>
            {[issue.state, issue.assignee, issue.priority]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          {issue.description && (
            <Text as="div" size="meta" wrap>
              {issue.description.slice(0, 280)}
            </Text>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={!!busy} onClick={() => onOpen(issue)}>
              Open {issue.key}
            </Button>
            {editor && issue.id && (
              <Button
                size="sm"
                disabled={!!busy}
                onClick={() =>
                  setTarget({ kind: "edit", key: issue.key, id: issue.id! })
                }
              >
                Edit {issue.key}
              </Button>
            )}
            <Button size="sm" disabled={!!busy} onClick={() => onCreate(issue)}>
              {issue.linked ? "Open workspace" : "Start workspace"}
            </Button>
          </div>
        </div>
      ))}
    </>
  );
}

export function ExternalTracker(props: Props) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <DialogContent size="lg" layout="scroll">
        <DialogHeader>
          <DialogTitle>Linear and Jira issues</DialogTitle>
          <DialogDescription>
            Only you can use this connection in{" "}
            {props.personal ? "Personal" : "this Space"}. Starting a workspace
            opens a draft for you to review.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="@container/tracker flex flex-col gap-3">
          <ChoiceGroup<ExternalTrackerProvider>
            track="tabs"
            fill
            label="Issue tracker"
            disabled={!!props.busy}
            value={props.provider}
            onChange={props.onProvider}
            options={[
              { value: "linear", label: "Linear" },
              { value: "jira", label: "Jira Cloud" },
            ]}
          />
          {props.busy && <PaneLoading row label={props.busy} />}
          <FieldError message={props.error} />
          {props.ready &&
            (props.account ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Text as="div" className="min-w-0 flex-1" size="meta" wrap>
                    {props.account}
                    {props.site ? " · " + props.site : ""}
                  </Text>
                  {!confirm && (
                    <Button
                      size="sm"
                      variant="quiet"
                      disabled={!!props.busy}
                      onClick={() => setConfirm(true)}
                    >
                      Disconnect
                    </Button>
                  )}
                </div>
                {confirm ? (
                  <div className="grid gap-2">
                    <Text as="div" wrap>
                      Remove this connection from this device? Existing
                      workspaces and provider issues stay intact.
                    </Text>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="quiet"
                        disabled={!!props.busy}
                        onClick={() => setConfirm(false)}
                      >
                        Keep connection
                      </Button>
                      <Button
                        variant="danger"
                        disabled={!!props.busy}
                        onClick={() => {
                          setConfirm(false);
                          props.onDisconnect();
                        }}
                      >
                        Remove connection
                      </Button>
                    </div>
                  </div>
                ) : (
                  <SearchIssues {...props} />
                )}
              </>
            ) : (
              <ConnectionForm {...props} />
            ))}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            disabled={!!props.busy}
            onClick={() => {
              setConfirm(false);
              props.onRefresh();
            }}
          >
            Refresh connection
          </Button>
          <Button onClick={props.onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
