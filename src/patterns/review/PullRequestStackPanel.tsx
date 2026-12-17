// Adapted from T3 Code PullRequestStackMenu and PullRequestStackLayers.
// MIT, Copyright (c) 2026 T3 Tools Inc. See NOTICE.
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  GitMerge,
  GitPullRequestArrow,
  Layers,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { Spinner } from "../../feedback/Spinner";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../overlays/Dialog";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import type { PullRequestMergeOptions } from "./PullRequestActionDialog";
import {
  normalizeGitHubPRMergeMethodSettings,
  resolveGitHubPRMergeMethods,
} from "./pull-request-merge-methods";
import {
  pullRequestStackMergeScope,
  stackRebaseScope,
  type PullRequestStack,
  type StackMergeMethod,
} from "./pull_request_stack";

const reasons = {
  "not-in-stack": "Refresh to check this pull request’s stack.",
  "no-open-layers": "Select an open pull request to merge through it.",
  "closed-layers":
    "Reopen the closed pull requests below this one before merging.",
  "draft-layers": "Mark the drafts in this merge ready for review first.",
  "missing-revisions": "Refresh the stack to verify the missing revisions.",
};

export interface PullRequestStackPanelProps {
  stack?: PullRequestStack;
  error?: string;
  number: number;
  remote: string;
  busy: boolean;
  autoMerge?: boolean;
  reviewing: "merge" | "enable" | "disable" | "rebase" | null;
  onReview(action: PullRequestStackPanelProps["reviewing"]): void;
  onRetry(): void;
  onSelect(layer: PullRequestStack["layers"][number]): void;
  readOptions(): Promise<PullRequestMergeOptions>;
  onConfirm(method: StackMergeMethod | null): Promise<void>;
}

export function PullRequestStackPanel(props: PullRequestStackPanelProps) {
  const { stack, number, error, busy, onRetry, onSelect, onReview, reviewing } =
    props;
  if (error)
    return (
      <div className="flex flex-wrap items-center gap-2" role="alert">
        <Text size="meta" tone="waiting" wrap>
          {error}
        </Text>
        <Button variant="secondary" disabled={busy} onClick={onRetry}>
          Refresh stack
        </Button>
      </div>
    );
  if (!stack) return <Spinner label="Checking pull request stack" />;
  const { position, layers, blocker } = pullRequestStackMergeScope(
    stack,
    number,
  );
  const rebase = stackRebaseScope(stack, number, props.autoMerge);
  const armed =
    props.autoMerge === true && stack.layers[position - 1]?.state === "open";
  const lower = stack.layers[position - 2];
  const upper = stack.layers[position];
  return (
    <div className="flex min-w-0 shrink-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1">
        <DropdownMenu>
          <MenuTrigger
            icon={Layers}
            variant="secondary"
            disabled={busy}
            label={`Stack #${stack.number}, layer ${position} of ${stack.layers.length}`}
          />
          <DropdownMenuContent align="start">
            {stack.layers
              .slice()
              .reverse()
              .map((layer) => (
                <MenuItem
                  key={layer.number}
                  label={`#${layer.number} ${layer.title || layer.headBranch}`}
                  count={
                    layer.isDraft && layer.state === "open"
                      ? "Draft"
                      : layer.state
                  }
                  icon={layer.number === number ? Check : undefined}
                  disabled={busy || layer.number === number}
                  onSelect={() => onSelect(layer)}
                />
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {lower && (
          <IconButton
            label={`Open lower pull request #${lower.number}`}
            disabled={busy}
            onClick={() => onSelect(lower)}
          >
            <ArrowDown />
          </IconButton>
        )}
        {upper && (
          <IconButton
            label={`Open upper pull request #${upper.number}`}
            disabled={busy}
            onClick={() => onSelect(upper)}
          >
            <ArrowUp />
          </IconButton>
        )}
        {armed ? (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => onReview("disable")}
          >
            Cancel stack auto-merge
          </Button>
        ) : (
          <>
            <Button
              icon={GitMerge}
              variant="primary"
              disabled={busy || !!blocker}
              onClick={() => onReview("merge")}
            >
              Merge through #{number}
            </Button>
            {props.autoMerge === false && (
              <Button
                icon={Clock}
                variant="secondary"
                disabled={busy || !!blocker}
                onClick={() => onReview("enable")}
              >
                Auto-merge through #{number}
              </Button>
            )}
          </>
        )}
        {rebase && (
          <Button
            icon={GitPullRequestArrow}
            variant="secondary"
            disabled={busy || !!rebase.blocker}
            onClick={() => onReview("rebase")}
          >
            Rebase stack
          </Button>
        )}
      </div>
      {rebase?.blocker && (
        <Text size="meta" tone="muted" wrap>
          {rebase.blocker}
        </Text>
      )}
      <Text size="meta" tone="muted" wrap>
        {armed
          ? `Auto-merge is enabled through #${number} into ${stack.base}.`
          : blocker
            ? reasons[blocker]
            : `Into ${stack.base} from ${layers.map((layer) => "#" + layer.number).join(", ")}`}
      </Text>
      {reviewing === "rebase" && rebase && !rebase.blocker && (
        <StackConfirmation {...props} stack={stack} layers={rebase.layers} />
      )}
      {reviewing &&
        reviewing !== "rebase" &&
        (armed
          ? reviewing === "disable"
          : !blocker && reviewing !== "disable") && (
          <StackConfirmation {...props} stack={stack} layers={layers} />
        )}
    </div>
  );
}

function StackConfirmation({
  stack,
  layers,
  number,
  remote,
  busy,
  reviewing,
  readOptions,
  onReview,
  onConfirm,
}: PullRequestStackPanelProps & {
  stack: PullRequestStack;
  layers: PullRequestStack["layers"];
}) {
  const rebase = reviewing === "rebase";
  const cancel = reviewing === "disable";
  const enable = reviewing === "enable";
  const [options, setOptions] = useState<PullRequestMergeOptions | null>();
  const [choice, setChoice] = useState<StackMergeMethod>();
  const submitted = useRef(false);
  useEffect(() => {
    let active = true;
    void readOptions().then(
      (value) => {
        if (active) setOptions(value);
      },
      () => {
        if (active) setOptions(null);
      },
    );
    return () => {
      active = false;
    };
  }, [readOptions]);
  const permitted =
    !!options &&
    ["WRITE", "MAINTAIN", "ADMIN"].includes(options.viewerPermission ?? "");
  const settings =
    options &&
    normalizeGitHubPRMergeMethodSettings({
      ...options,
      defaultMethod: options.viewerDefaultMergeMethod,
    });
  const { methods } = resolveGitHubPRMergeMethods(settings);
  const available =
    permitted &&
    (rebase ||
      cancel ||
      (!!settings &&
        methods.some((method) => settings.allowedMethods[method])));
  const selected = choice && methods.includes(choice) ? choice : methods[0];
  const confirm = async () => {
    if (!available || busy || submitted.current) return;
    submitted.current = true;
    try {
      if (rebase || cancel) await onConfirm(null);
      else if (selected) await onConfirm(selected);
    } finally {
      submitted.current = false;
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !submitted.current) onReview(null);
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {rebase
              ? "Rebase"
              : cancel
                ? "Cancel auto-merge for"
                : enable
                  ? "Auto-merge"
                  : "Merge"}{" "}
            stack #{stack.number} through #{number}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="body" wrap>
            {rebase
              ? `As @${stack.viewer}, rebase these open branches from bottom to top onto ${stack.base} in a temporary checkout. Only branches in ${remote} are eligible.`
              : cancel
                ? `As @${stack.viewer} on ${remote}, turn off auto-merge on #${number} and the layers it covers. This cannot undo a completed merge or cancel separate requests on other layers.`
                : enable
                  ? `As @${stack.viewer} on ${remote}, allow GitHub to merge through #${number} into ${stack.base} when requirements pass. It may merge immediately. Higher layers stay out of this request.`
                  : `Merge into ${stack.base} on ${remote} as @${stack.viewer}. GitHub will process these revisions in order. Higher layers stay out of this merge.`}
          </Text>
          {rebase && (
            <Text size="body" tone="waiting" wrap>
              This rewrites remote branch history and may restart checks. The
              atomic force-with-lease push updates all changed branches together
              or none. Your local checkout stays unchanged.
            </Text>
          )}
          {layers.map((layer) => (
            <div key={layer.number} className="grid min-w-0 gap-1">
              <Text size="body" weight="medium" wrap>
                #{layer.number} {layer.title}
              </Text>
              <Text size="meta" tone="muted" wrap className="break-all">
                {layer.headBranch} at{" "}
                {rebase ? layer.headSha : layer.headSha.slice(0, 12)}
              </Text>
            </div>
          ))}
          {options === undefined ? (
            <Spinner label="Checking stack permissions" />
          ) : available && (cancel || rebase) ? null : available && selected ? (
            <ChoiceGroup
              label="Merge method"
              value={selected}
              disabled={busy}
              fill
              options={methods.map((value) => ({
                value,
                label: {
                  merge: "Merge commit",
                  squash: "Squash",
                  rebase: "Rebase",
                }[value],
              }))}
              onChange={setChoice}
            />
          ) : (
            <Text size="meta" tone="waiting" wrap>
              {!options
                ? "Couldn’t verify permissions. Close and reopen to retry."
                : !permitted
                  ? "GitHub write access is required to change this stack."
                  : "This repository has no enabled merge method."}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => onReview(null)}
          >
            Cancel
          </Button>
          <Button
            variant={rebase ? "danger" : "primary"}
            disabled={!available || busy}
            onClick={() => void confirm()}
          >
            {rebase
              ? "Confirm stack rebase"
              : cancel
                ? "Confirm cancellation"
                : enable
                  ? "Confirm stack auto-merge"
                  : "Confirm stack merge"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
