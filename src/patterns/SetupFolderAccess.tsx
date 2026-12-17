// T3 Code WelcomePage.tsx (3230a8a3) selection and explicit opt-out.
// MIT, Copyright (c) 2026 T3 Tools Inc., see NOTICE.
import { useState } from "react";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { ChoiceList } from "../controls/ChoiceList";
import { FieldError } from "../controls/Field";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

export interface SetupFolderRecipient {
  id: string;
  name: string;
  engine: string;
}

/** Review just the selected folders, then choose which personal agents may use them. */
export function SetupFolderAccess({
  agents,
  folders,
  busy,
  failed,
  onGrant,
  onRetry,
  onSkip,
  onBack,
}: {
  agents: readonly SetupFolderRecipient[];
  folders: readonly string[];
  busy: boolean;
  failed: readonly { name: string; path: string }[];
  onGrant(ids: string[], writes: boolean): void;
  onRetry(): void;
  onSkip(): void;
  onBack(): void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [mode, setMode] = useState<"read" | "edit">("read");
  const retry = failed.length > 0 || !agents.length;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onBack();
      }}
    >
      <DialogContent size="sm" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Review folder access</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {failed.length ? (
            <>
              <FieldError message="Couldn’t confirm access for the folders below. Retry checks these requests again. Completed grants stay in place." />
              {failed.map(({ name, path }, index) => (
                <Text key={index} size="control" wrap className="break-all">
                  {name} / {path}
                </Text>
              ))}
            </>
          ) : !agents.length ? (
            <FieldError message="Couldn’t verify a personal agent for a ready engine in this window. Try again or skip folder access." />
          ) : (
            <>
              <Text wrap size="control">
                Choose which agents can use these folders on this computer.
                Access lasts until you remove it in the agent’s folder settings.
              </Text>
              {folders.map((path) => (
                <Text key={path} size="meta" wrap className="break-all">
                  {path}
                </Text>
              ))}
              <ChoiceList
                label="Personal agents"
                multiple
                disabled={busy}
                options={agents.map(({ id, name, engine }) => ({
                  value: id,
                  label: name,
                  description: engine,
                }))}
                selected={ids}
                onSelect={(id) =>
                  setIds((current) =>
                    current.includes(id)
                      ? current.filter((item) => item !== id)
                      : [...current, id],
                  )
                }
              />
              <ChoiceGroup<"read" | "edit">
                label="Folder permission"
                fill
                value={mode}
                onChange={setMode}
                disabled={busy}
                options={[
                  { value: "read", label: "Read only" },
                  { value: "edit", label: "Read and write" },
                ]}
              />
              <Text wrap size="meta" tone="muted">
                {mode === "read"
                  ? "Existing write access stays unchanged."
                  : "Each selected agent can change files in every folder listed above."}
              </Text>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button disabled={busy} variant="quiet" onClick={onBack}>
            Back
          </Button>
          <Button disabled={busy} variant="quiet" onClick={onSkip}>
            {failed.length ? "Skip remaining" : "Skip folders"}
          </Button>
          {retry ? (
            <Button disabled={busy} variant="primary" onClick={onRetry}>
              Try again
            </Button>
          ) : (
            <Button
              disabled={busy || !ids.length}
              variant="primary"
              onClick={() => onGrant(ids, mode === "edit")}
            >
              {mode === "read" ? "Grant read access" : "Grant write access"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
