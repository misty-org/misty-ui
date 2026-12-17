// Adapted from Orca's PRActionsMergeMenu and pull-request-page/actions.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../overlays/Dialog";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Field } from "../../controls/Field";
import { Switch } from "../../controls/Switch";
import { Text } from "../../display/Text";
import { PullRequestChecks, type PullRequestCheck } from "./PullRequestChecks";
import {
  normalizeGitHubPRMergeMethodSettings,
  resolveGitHubPRMergeMethods,
  type GitHubPRMergeMethod,
} from "./pull-request-merge-methods";

const titles = {
  merge: "Merge",
  ready: "Mark ready for review",
  draft: "Convert to draft",
  close: "Close pull request",
  reopen: "Reopen pull request",
  "disable-auto": "Disable auto-merge",
};
const labels = { merge: "Merge commit", rebase: "Rebase", squash: "Squash" };
const explanations = {
  ready: "Reviewers can now start reviewing this pull request.",
  draft: "This stops the pull request from merging until it is marked ready.",
  close: "This closes the pull request and keeps its branch.",
  reopen: "This returns the pull request to the open list.",
  "disable-auto":
    "The repository will stop merging this request automatically.",
};

export type PullRequestAction = keyof typeof titles;
export type PullRequestMergeOptions = {
  viewerDefaultMergeMethod?: string | null;
  mergeCommitAllowed: boolean;
  squashMergeAllowed: boolean;
  rebaseMergeAllowed: boolean;
  viewerPermission?: string | null;
};
export interface PullRequestActionDialogProps {
  number: number;
  title: string;
  action: PullRequestAction;
  head: string;
  base: string;
  headSha?: string | null;
  mergeState?: string | null;
  checks?: readonly PullRequestCheck[];
  allowAuto?: boolean;
  readOptions?: () => Promise<PullRequestMergeOptions>;
  onClose: () => void;
  onSubmit: (
    method: GitHubPRMergeMethod | undefined,
    auto: boolean,
  ) => Promise<unknown>;
}

/** Mount for one reviewed revision. Switching requests discards unconfirmed actions. */
export function PullRequestActionDialog({
  number,
  title,
  action,
  head,
  base,
  headSha,
  mergeState,
  checks,
  allowAuto,
  readOptions,
  onClose,
  onSubmit,
}: PullRequestActionDialogProps) {
  const merge = action === "merge";
  const [preferences, setPreferences] =
    useState<PullRequestMergeOptions | null>();
  const [choice, setChoice] = useState<GitHubPRMergeMethod>();
  const [auto, setAuto] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  const submitted = useRef(false);
  const load = merge && headSha ? readOptions : undefined;
  useEffect(() => {
    if (!load) return;
    let live = true;
    void load().then(
      (settings) => {
        if (live) setPreferences(settings);
      },
      () => {
        if (live) setPreferences(null);
      },
    );
    return () => {
      live = false;
    };
  }, [load]);
  const settings = preferences
    ? normalizeGitHubPRMergeMethodSettings({
        ...preferences,
        defaultMethod: preferences.viewerDefaultMergeMethod,
      })
    : undefined;
  const { methods, defaultMethod } = resolveGitHubPRMergeMethods(settings);
  const selected = choice && methods.includes(choice) ? choice : defaultMethod;
  const waiting = !!load && preferences === undefined;
  const unavailable =
    !!preferences &&
    !preferences.mergeCommitAllowed &&
    !preferences.rebaseMergeAllowed &&
    !preferences.squashMergeAllowed;
  const conflict = merge && mergeState === "DIRTY";
  const disabled = pending || waiting || unavailable || conflict;
  const confirm = async () => {
    if (disabled || submitted.current) return;
    submitted.current = true;
    setPending(true);
    setFailure(undefined);
    try {
      await onSubmit(load ? selected : undefined, auto);
      onClose();
    } catch (e) {
      submitted.current = false;
      setPending(false);
      setFailure(
        e instanceof Error
          ? e.message
          : typeof e === "string"
            ? e
            : "Couldn't update this pull request.",
      );
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !submitted.current) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {titles[action]} #{number}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="body" weight="medium" wrap>
            {title}
          </Text>
          <Text size="meta" tone="muted" wrap className="break-all">
            {head} → {base}
            {headSha ? " · " + headSha.slice(0, 8) : ""}
          </Text>
          {merge ? (
            <>
              {checks?.length ? <PullRequestChecks checks={checks} /> : null}
              {waiting && (
                <Text size="meta" tone="muted">
                  Checking merge options…
                </Text>
              )}
              {preferences === null && (
                <Text size="meta" tone="waiting" wrap>
                  Couldn’t read repository preferences. GitHub will check your
                  selection.
                </Text>
              )}
              {unavailable ? (
                <Text size="meta" tone="waiting" wrap>
                  The repository has no enabled merge method.
                </Text>
              ) : (
                load &&
                !waiting && (
                  <ChoiceGroup
                    label="Merge method"
                    value={selected}
                    options={methods.map((value) => ({
                      value,
                      label: labels[value],
                    }))}
                    onChange={setChoice}
                    disabled={pending}
                    fill
                  />
                )
              )}
              {conflict ? (
                <Text size="meta" tone="waiting" wrap>
                  Resolve conflicts and refresh before merging.
                </Text>
              ) : (
                allowAuto && (
                  <Field
                    label="Auto-merge when requirements pass"
                    layout="inline"
                  >
                    <Switch
                      checked={auto}
                      disabled={disabled}
                      onCheckedChange={setAuto}
                    />
                  </Field>
                )
              )}
              {auto && (
                <Text size="meta" tone="muted" wrap>
                  The provider can merge immediately if all requirements are
                  met.
                </Text>
              )}
            </>
          ) : (
            <Text size="meta" wrap>
              {explanations[action]}
            </Text>
          )}
          {failure && (
            <div role="alert">
              <Text size="meta" tone="danger" wrap>
                {failure}
              </Text>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant={action === "close" ? "danger" : "primary"}
            onClick={() => void confirm()}
            disabled={disabled}
          >
            {auto ? "Enable auto-merge" : titles[action]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
