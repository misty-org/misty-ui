import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../controls/Button";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

export type TaskDispatchMode = "assign_agent" | "run_in_work";
export type TaskCompletionPolicy = "human_review" | "auto_complete";

export interface TaskDispatchOption {
  value: string;
  label: string;
}

export interface TaskDispatchConfirmPayload {
  mode: TaskDispatchMode;
  sessionTarget: "new" | "existing";
  existingSessionId?: string;
  agentId?: string;
  workspaceId: string;
  checkoutId: string;
  createNewWorktree: boolean;
  newWorktreeBranch?: string;
  deviceId: string;
  completionPolicy: TaskCompletionPolicy;
}

export interface TaskDispatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskKey: string;
  taskTitle: string;
  humanAssigneeName?: string;
  initialMode?: TaskDispatchMode;
  workspaces: readonly TaskDispatchOption[];
  initialWorkspaceId?: string;
  checkoutsByWorkspace: Record<string, readonly TaskDispatchOption[]>;
  lastCheckoutByWorkspace?: Record<string, string>;
  existingSessions: readonly TaskDispatchOption[];
  agents: readonly TaskDispatchOption[];
  devices: readonly TaskDispatchOption[];
  initialDeviceId?: string;
  busy?: boolean;
  error?: string;
  onConfirm: (payload: TaskDispatchConfirmPayload) => void;
}

export function TaskDispatchDialog({
  open,
  onOpenChange,
  taskKey,
  taskTitle,
  humanAssigneeName,
  initialMode = "run_in_work",
  workspaces,
  initialWorkspaceId,
  checkoutsByWorkspace,
  lastCheckoutByWorkspace,
  existingSessions,
  agents,
  devices,
  initialDeviceId,
  busy = false,
  error,
  onConfirm,
}: TaskDispatchDialogProps) {
  const [mode, setMode] = useState<TaskDispatchMode>(initialMode);
  const [sessionTarget, setSessionTarget] = useState<"new" | "existing">("new");
  const [existingSessionId, setExistingSessionId] = useState(existingSessions[0]?.value ?? "");
  const [agentId, setAgentId] = useState(agents[0]?.value ?? "");
  const [workspaceId, setWorkspaceId] = useState(initialWorkspaceId ?? workspaces[0]?.value ?? "");
  const [checkoutId, setCheckoutId] = useState("");
  const [createNewWorktree, setCreateNewWorktree] = useState(false);
  const [newWorktreeBranch, setNewWorktreeBranch] = useState("");
  const [deviceId, setDeviceId] = useState(initialDeviceId ?? devices[0]?.value ?? "local");
  const [completionPolicy, setCompletionPolicy] = useState<TaskCompletionPolicy>("human_review");

  const checkouts = checkoutsByWorkspace[workspaceId] ?? [];

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setCreateNewWorktree(false);
    setNewWorktreeBranch("");
    const wsId = initialWorkspaceId ?? workspaces[0]?.value ?? "";
    setWorkspaceId(wsId);
    const remembered = lastCheckoutByWorkspace?.[wsId];
    const wsCheckouts = checkoutsByWorkspace[wsId] ?? [];
    setCheckoutId(
      remembered && wsCheckouts.some((c) => c.value === remembered)
        ? remembered
        : (wsCheckouts[0]?.value ?? "default"),
    );
    setDeviceId(initialDeviceId ?? devices[0]?.value ?? "local");
    setAgentId(agents[0]?.value ?? "");
    setExistingSessionId(existingSessions[0]?.value ?? "");
    setSessionTarget("new");
    setCompletionPolicy("human_review");
  }, [
    open,
    initialMode,
    initialWorkspaceId,
    initialDeviceId,
    workspaces,
    checkoutsByWorkspace,
    lastCheckoutByWorkspace,
    devices,
    agents,
    existingSessions,
  ]);

  const handleWorkspaceChange = (nextWs: string) => {
    setWorkspaceId(nextWs);
    setCreateNewWorktree(false);
    const remembered = lastCheckoutByWorkspace?.[nextWs];
    const nextCheckouts = checkoutsByWorkspace[nextWs] ?? [];
    setCheckoutId(
      remembered && nextCheckouts.some((c) => c.value === remembered)
        ? remembered
        : (nextCheckouts[0]?.value ?? "default"),
    );
  };

  const canConfirm =
    !busy &&
    Boolean(workspaceId) &&
    Boolean(deviceId) &&
    (!createNewWorktree || Boolean(newWorktreeBranch.trim())) &&
    (sessionTarget === "new" || Boolean(existingSessionId));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "run_in_work" ? `Run ${taskKey} in Work` : `Assign ${taskKey} to agent`}
          </DialogTitle>
          <DialogDescription>{taskTitle}</DialogDescription>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Button
              size="md"
              variant={mode === "run_in_work" ? "primary" : "quiet"}
              onClick={() => setMode("run_in_work")}
            >
              Run in Work
            </Button>
            <Button
              size="md"
              variant={mode === "assign_agent" ? "primary" : "quiet"}
              onClick={() => setMode("assign_agent")}
            >
              Assign to agent
            </Button>
            {mode === "run_in_work" && humanAssigneeName ? (
              <Badge>Keeps {humanAssigneeName}</Badge>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Text size="caption" weight="medium">
              Session
            </Text>
            <div className="flex items-center gap-2">
              <Button
                size="md"
                variant={sessionTarget === "new" ? "secondary" : "quiet"}
                onClick={() => setSessionTarget("new")}
              >
                New session
              </Button>
              <Button
                size="md"
                variant={sessionTarget === "existing" ? "secondary" : "quiet"}
                disabled={existingSessions.length === 0}
                onClick={() => setSessionTarget("existing")}
              >
                Existing session
              </Button>
            </div>
            {sessionTarget === "new" && agents.length > 0 ? (
              <OptionSelect
                value={agentId}
                onValueChange={setAgentId}
                options={[...agents]}
                aria-label="Agent"
              />
            ) : null}
            {sessionTarget === "existing" ? (
              <OptionSelect
                value={existingSessionId}
                onValueChange={setExistingSessionId}
                options={[...existingSessions]}
                aria-label="Existing agent session"
              />
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <Text size="caption" weight="medium">
                Workspace
              </Text>
              <OptionSelect
                value={workspaceId}
                onValueChange={handleWorkspaceChange}
                options={[...workspaces]}
                aria-label="Workspace"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Text size="caption" weight="medium">
                Device
              </Text>
              <OptionSelect
                value={deviceId}
                onValueChange={setDeviceId}
                options={[...devices]}
                aria-label="Device"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Text size="caption" weight="medium">
                Branch / worktree
              </Text>
              <Button
                size="md"
                variant="quiet"
                onClick={() => setCreateNewWorktree((v) => !v)}
              >
                <Plus className="h-4 w-4 mr-1" />
                {createNewWorktree ? "Use existing" : "New worktree"}
              </Button>
            </div>
            {createNewWorktree ? (
              <Input
                value={newWorktreeBranch}
                onChange={(e) => setNewWorktreeBranch(e.target.value)}
                placeholder={`feat/${taskKey.toLowerCase()}`}
                aria-label="New worktree branch name"
              />
            ) : (
              <OptionSelect
                value={checkoutId}
                onValueChange={setCheckoutId}
                options={checkouts.length > 0 ? [...checkouts] : [{ value: "default", label: "Default folder" }]}
                aria-label="Branch or worktree"
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Text size="caption" weight="medium">
              On completion
            </Text>
            <OptionSelect
              value={completionPolicy}
              onValueChange={(v) => setCompletionPolicy(v as TaskCompletionPolicy)}
              options={[
                { value: "human_review", label: "Human review (default)" },
                { value: "auto_complete", label: "Auto-complete task" },
              ]}
              aria-label="Completion behavior"
            />
          </div>

          {error ? (
            <Text size="caption" className="text-tone-red">
              {error}
            </Text>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button variant="quiet" size="md" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!canConfirm}
            onClick={() =>
              onConfirm({
                mode,
                sessionTarget,
                ...(sessionTarget === "existing" ? { existingSessionId } : { agentId }),
                workspaceId,
                checkoutId: createNewWorktree ? newWorktreeBranch.trim() : checkoutId,
                createNewWorktree,
                ...(createNewWorktree ? { newWorktreeBranch: newWorktreeBranch.trim() } : {}),
                deviceId,
                completionPolicy,
              })
            }
          >
            Confirm &amp; Queue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
