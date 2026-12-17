// T3 Code BranchToolbar.tsx and BranchToolbarEnvModeSelector.tsx
// (3230a8a3, MIT © 2026 T3 Tools Inc.). Explicit, private draft review.
import { useRef, useState, type ReactNode } from "react";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { ChoiceList } from "../controls/ChoiceList";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "../overlays/Dialog";

// T3 packages/shared/src/git.ts and BranchToolbar.logic.ts. Keep both
// literal and decomposed matches. Greek final sigma folds to regular sigma.
function foldRefSearchText(value: string): string {
  return value.toLowerCase().replace(/ς/g, "σ");
}
function refSearchMatches(name: string, query: string): boolean {
  return (
    foldRefSearchText(name).includes(foldRefSearchText(query)) ||
    foldRefSearchText(name.normalize("NFD")).includes(
      foldRefSearchText(query.normalize("NFD")),
    )
  );
}

type Branch = { value: string; label: string; sha: string };
type Mode = "workspace" | "previousWorktree" | "branch";
type Choice = { previous: boolean; branch: string; model: string };
export function DraftWorkspaceDialog({
  action,
  provider,
  permission,
  models,
  selected,
  prompt,
  clone,
  branches,
  previous,
  phase,
  folder,
  error,
  answer,
  children,
  onLocate,
  onShow,
  onClose,
  onRun,
  onStop,
}: {
  action: Mode;
  provider: string;
  permission: "plan" | "supervised";
  models: readonly { label: string; value: string }[];
  selected?: string;
  prompt: string;
  clone?: string;
  branches: readonly Branch[];
  previous?: { folder: string; branch: Branch };
  phase?: "preparing" | "running" | "failed" | "stopped" | "completed";
  folder?: string;
  error?: string;
  answer?: ReactNode;
  children?: ReactNode;
  onLocate?(): void;
  onShow(): void;
  onClose(): void;
  onRun(choice: Choice): void;
  onStop(): void;
}) {
  const [source, setSource] = useState(
    action === "previousWorktree" ? "previous" : "new",
  );
  const [branch, setBranch] = useState("head");
  const [filter, setFilter] = useState("");
  const [model, setModel] = useState(selected ?? "");
  const [approval, setApproval] = useState("");
  const cancel = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const reuse = source === "previous";
  const current = reuse
    ? previous?.branch
    : branches.find((row) => row.value === branch);
  const token = JSON.stringify([
    source,
    model,
    current,
    clone,
    reuse ? previous?.folder : "",
    provider,
    permission,
    prompt,
  ]);
  const approved = token === approval;
  const active = phase === "preparing" || phase === "running";
  const query = filter.replace(/^[ \t\n\r\f\v]+|[ \t\n\r\f\v]+$/g, "");
  const sanitized = query.replace(/[ \t\n\r\f\v]+/g, "-");
  const choices = branches.filter(
    (item) =>
      !query ||
      refSearchMatches(item.label, query) ||
      (sanitized !== query && refSearchMatches(item.label, sanitized)) ||
      item.sha.includes(query.toLowerCase()),
  );
  const canRun = Boolean(
    clone &&
    current &&
    (reuse || choices.slice(0, 100).some((row) => row.value === branch)) &&
    models.some((item) => item.value === model) &&
    approved &&
    !phase &&
    !error,
  );
  const reset = () => setApproval("");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !active) onClose();
      }}
    >
      <DialogContent
        layout="scroll"
        size="lg"
        hideClose={active}
        onPointerDownOutside={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (action === "branch" ? search.current : cancel.current)?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.repeat) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {phase
              ? "Private worktree run"
              : action === "branch"
                ? "Choose a starting branch"
                : "Choose a draft workspace"}
          </DialogTitle>
          <DialogDescription>
            Run a fresh {provider} session in {permission} mode. The CLI may
            send your prompt and code to its provider. Your channel draft stays
            here and nothing posts to the channel. Leaving this chat stops the
            run.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid content-start gap-3">
          {!phase && (
            <>
              <ChoiceList
                label="Workspace"
                selected={[source]}
                onSelect={(value) => {
                  reset();
                  setSource(value);
                }}
                options={[
                  {
                    label: "Current chat",
                    value: "chat",
                    description:
                      "Keep editing in this chat without starting a run.",
                  },
                  {
                    label: "New worktree",
                    value: "new",
                    description:
                      "Start from a detached commit. Local edits in the original checkout stay there.",
                  },
                  {
                    label: "Previous worktree",
                    value: "previous",
                    description:
                      previous?.folder ??
                      "Only available after a private run here in this session.",
                    disabled: !previous,
                  },
                ]}
              />
              {source !== "chat" && (
                <>
                  {!clone && !error && (
                    <PaneLoading inline label="Checking the linked checkout" />
                  )}
                  {clone && reuse && !previous && (
                    <Text wrap tone="muted">
                      No previous worktree is available for this draft. Choose a
                      new worktree to start.
                    </Text>
                  )}
                  {!reuse && (
                    <>
                      <Input
                        aria-label="Filter starting branches"
                        placeholder="Find a branch or commit"
                        ref={search}
                        value={filter}
                        onChange={(event) => {
                          reset();
                          setFilter(event.target.value);
                        }}
                      />
                      {clone && (
                        <div className="max-h-44 min-w-0 overflow-auto">
                          {choices.length ? (
                            <ChoiceList
                              label="Starting branch"
                              selected={[branch]}
                              options={choices.slice(0, 100).map((item) => ({
                                ...item,
                                description: item.sha.slice(0, 12),
                              }))}
                              onSelect={(value) => {
                                reset();
                                setBranch(value);
                              }}
                            />
                          ) : (
                            <Text tone="muted" wrap>
                              No matching branches
                            </Text>
                          )}
                          {choices.length > 100 && (
                            <Text tone="muted" wrap>
                              Showing the first 100 results. Filter by branch
                              name to narrow the list.
                            </Text>
                          )}
                        </div>
                      )}
                    </>
                  )}
                  <OptionSelect
                    aria-label="Local model"
                    value={model}
                    options={models}
                    onValueChange={(value) => {
                      reset();
                      setModel(value);
                    }}
                    placeholder="Choose a model"
                  />
                  {models.length === 0 && (
                    <Text tone="muted" wrap>
                      Choose a named model in the composer before opening the
                      workspace.
                    </Text>
                  )}
                </>
              )}
            </>
          )}
          {source !== "chat" && current && (
            <Text
              size="meta"
              wrap
              className="select-text [overflow-wrap:anywhere]"
            >
              {current.label} at {current.sha}
              <br />
              {folder ?? (reuse ? previous?.folder : clone)}
            </Text>
          )}
          <Text
            as="div"
            wrap
            className="max-h-40 select-text overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]"
          >
            {prompt}
          </Text>
          {!phase && source !== "chat" && clone && current && (
            <label className="flex min-w-0 items-start gap-2">
              <Checkbox
                checked={approved}
                onCheckedChange={(yes) =>
                  setApproval(yes === true ? token : "")
                }
                disabled={!model}
              />
              <Text wrap>
                {reuse
                  ? "Allow the CLI to use this worktree and any changes already in it."
                  : "Allow Misty to create a separate worktree at this commit and run the selected model."}
              </Text>
            </label>
          )}
          {phase && (
            <Text role="status" tone="muted">
              {provider} / {model}, {phase}
            </Text>
          )}
          {error && (
            <Text role="alert" wrap tone="danger">
              {error}
            </Text>
          )}
          {onLocate && !phase && source !== "chat" && (
            <Button onClick={onLocate}>Locate local clone</Button>
          )}
          {children}
        </DialogBody>
        <DialogFooter>
          {answer}
          {folder && (
            <Button variant="quiet" onClick={onShow}>
              Show worktree
            </Button>
          )}
          {active ? (
            <Button onClick={onStop}>Stop</Button>
          ) : (
            <Button ref={cancel} variant="secondary" onClick={onClose}>
              {phase ? "Close" : source === "chat" ? "Keep editing" : "Cancel"}
            </Button>
          )}
          {!phase && source !== "chat" && (
            <Button
              variant="primary"
              disabled={!canRun}
              onClick={() => {
                if (canRun) onRun({ previous: reuse, branch, model });
              }}
            >
              Run privately
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
