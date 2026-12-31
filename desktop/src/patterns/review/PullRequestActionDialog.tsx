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
import { PullRequestChecks } from "./PullRequestChecks";
import type { PullRequestCheck } from "@misty-ui/shared/patterns/review/pullRequestChecks";
import type { GitHubPRMergeMethod } from "@misty-ui/shared/patterns/review/pull-request-merge-methods";
import {
  hasMergeConflict,
  mergeChoices,
  mergeMethodLabels as labels,
  mergeWords,
  pullRequestActionExplanations as explanations,
  pullRequestActionTitles as titles,
  pullRequestActionVerbs as verbs,
  type PullRequestAction,
  type PullRequestMergeOptions,
} from "@misty-ui/shared/patterns/review/pullRequestActions";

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
  const { methods, selected, unavailable } = mergeChoices(preferences, choice);
  const waiting = !!load && preferences === undefined;
  const conflict = merge && hasMergeConflict(mergeState);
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
                  {mergeWords.reading}
                </Text>
              )}
              {preferences === null && (
                <Text size="meta" tone="waiting" wrap>
                  {mergeWords.unread}
                </Text>
              )}
              {unavailable ? (
                <Text size="meta" tone="waiting" wrap>
                  {mergeWords.noMethod}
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
                  {mergeWords.conflict}
                </Text>
              ) : (
                allowAuto && (
                  <Field label={mergeWords.auto} layout="inline">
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
                  {mergeWords.autoNow}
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
            {auto ? mergeWords.enableAuto : verbs[action]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
