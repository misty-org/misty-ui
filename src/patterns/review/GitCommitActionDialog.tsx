// Adapted from Orca GitGraphCommitConfirmStrip and git-graph-commit-action-copy.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Field } from "../../controls/Field";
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
import { isBranchNameValid } from "./source-control/branches/branch-switch-target";

const actions = {
  cherryPick: {
    title: "Cherry-pick commit?",
    confirm: "Cherry-pick",
    description:
      "Apply these changes as a new commit. You may need to resolve conflicts.",
  },
  revert: {
    title: "Revert commit?",
    confirm: "Revert",
    description:
      "Create a new commit that undoes these changes. The original commit stays in the history.",
  },
  branch: {
    title: "Create branch here",
    confirm: "Create branch",
    description:
      "Create a local branch at this commit. Your current checkout stays unchanged.",
  },
  continue: {
    title: "Continue Git operation?",
    confirm: "Continue",
    description:
      "Commit the staged changes and continue the current operation. Review all staged files before continuing.",
  },
  abort: {
    title: "Abort Git operation?",
    confirm: "Abort",
    description:
      "Return to the state before this operation. Git discards your in-progress conflict resolutions, including edits you already staged.",
  },
};

export interface GitCommitActionDialogProps {
  action: keyof typeof actions;
  sha: string;
  branch: string;
  subject?: string;
  pending: boolean;
  error?: string;
  onConfirm: (name?: string) => void;
  onClose: () => void;
}

/** Review one exact local commit. The owner rechecks the checkout before applying the action. */
export function GitCommitActionDialog(props: GitCommitActionDialogProps) {
  return (
    <ReviewCommit
      key={JSON.stringify([props.action, props.sha, props.branch])}
      {...props}
    />
  );
}

function ReviewCommit({
  action,
  sha,
  branch,
  subject,
  pending,
  error,
  onConfirm,
  onClose,
}: GitCommitActionDialogProps) {
  const [name, setName] = useState("");
  const creating = action === "branch";
  const { title, description, confirm } = actions[action];
  const invalidName =
    creating &&
    (!isBranchNameValid(name) || name === "HEAD" || name === branch);
  const blocked = pending || invalidName || !sha.trim();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent size="md" hideClose={pending}>
        <form
          className="grid min-w-0 gap-4"
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            if (blocked) return;
            if (creating) onConfirm(name);
            else onConfirm();
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid min-w-0 gap-3">
            <div className="grid min-w-0 gap-1">
              <Text size="control" weight="medium" wrap>
                {branch ? (
                  <>
                    Current branch <bdi>{branch}</bdi>
                  </>
                ) : (
                  "Detached HEAD"
                )}
              </Text>
              {subject && (
                <Text size="body" wrap>
                  <bdi>{subject}</bdi>
                </Text>
              )}
              <Text size="meta" tone="muted" className="font-mono" wrap>
                {sha}
              </Text>
            </div>
            {creating && (
              <Field
                label="Branch name"
                error={
                  name && invalidName
                    ? name === branch
                      ? "This is the current branch. Choose a new name."
                      : "Enter a valid branch name, such as fix/sidebar."
                    : undefined
                }
              >
                <Input
                  autoFocus
                  disabled={pending}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="none"
                />
              </Field>
            )}
            {error && (
              <Text role="alert" size="control" tone="danger" wrap>
                {error}
              </Text>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="quiet"
              size="lg"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={action === "abort" ? "danger" : "primary"}
              size="lg"
              disabled={blocked}
            >
              {confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
