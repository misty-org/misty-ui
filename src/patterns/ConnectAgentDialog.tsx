// Adapted from T3 Code apps/web/src/components/auth/ConnectAgentSurface.tsx
// and ConnectAgentSurface.logic.ts, 3230a8a3. MIT © 2026 T3 Tools Inc.
import { useState } from "react";
import { Button } from "../controls/Button";
import { Field, FieldError } from "../controls/Field";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";
import { PropertyList } from "../display/PropertyList";
import { Text } from "../display/Text";
import { useNow } from "../hooks/use_now";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

export type AgentAccess = "read-only" | "read-write";

export interface AgentConnectionReview {
  name: string;
  origin: string;
  spaceId: string;
  expiresAt: number;
  ceiling: AgentAccess;
}

export function resolveMcpAccess(
  requested: AgentAccess | null,
  ceiling: AgentAccess,
): AgentAccess {
  return requested === "read-write" && ceiling === "read-write"
    ? requested
    : "read-only";
}

export interface ConnectAgentDialogProps {
  account: string;
  server: string;
  spaces: readonly { id: string; name: string }[];
  review?: AgentConnectionReview;
  busy: boolean;
  error?: string;
  onLookup: (code: string) => void;
  onDecision: (
    decision:
      | { action: "deny" }
      | { action: "approve"; spaceId: string; access: AgentAccess },
  ) => void;
  onClose: () => void;
}

function AccessReview({
  review,
  account,
  server,
  spaces,
  busy,
  error,
  onDecision,
}: ConnectAgentDialogProps & { review: AgentConnectionReview }) {
  const now = useNow("second");
  const expired = !Number.isFinite(review.expiresAt) || now >= review.expiresAt;
  const [selected, setSelected] = useState("");
  const [requested, setRequested] = useState<AgentAccess | null>(null);
  const spaceId = review.spaceId || selected;
  const space = spaces.find((item) => item.id === spaceId);
  const access = resolveMcpAccess(requested, review.ceiling);
  const unavailable = Boolean(review.spaceId && !space);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Review agent access</DialogTitle>
        <DialogDescription>
          Check the return address before approving. The app supplies its own
          name.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="grid gap-4">
        <PropertyList
          layout="info"
          items={[
            { label: "App", value: <bdi>{review.name}</bdi> },
            {
              label: "Returns to",
              value: <bdi dir="ltr">{review.origin}</bdi>,
            },
            { label: "Misty server", value: <bdi dir="ltr">{server}</bdi> },
            { label: "Account", value: account },
          ]}
        />
        <Field
          label="Space"
          error={
            unavailable
              ? "The requested Space is unavailable on this account."
              : !spaces.length
                ? "No Spaces are available."
                : undefined
          }
        >
          <OptionSelect
            aria-label="Space"
            value={space?.id ?? ""}
            disabled={busy || expired || !!review.spaceId || !spaces.length}
            placeholder="Choose a Space"
            options={spaces.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            onValueChange={(value) => {
              setSelected(value);
              setRequested(null);
            }}
          />
        </Field>
        <Field label="Access">
          <OptionSelect
            aria-label="Access"
            value={access}
            disabled={
              busy || expired || !space || review.ceiling === "read-only"
            }
            options={[
              { value: "read-only", label: "Read only" },
              {
                value: "read-write",
                label: "Read and write",
                disabled: review.ceiling === "read-only",
              },
            ]}
            onValueChange={(value) =>
              setRequested(value === "read-write" ? "read-write" : "read-only")
            }
          />
        </Field>
        <Text size="meta" tone="muted">
          The agent can list channels, tasks and artifacts, and read agent
          threads and notes in this Space.
          {access === "read-write"
            ? " It can also create tasks and leave labeled comments in agent threads."
            : ""}{" "}
          It cannot post in Team chats or control your computer.
        </Text>
        <FieldError
          message={
            expired
              ? "This request expired. Start again from your agent."
              : error
          }
        />
      </DialogBody>
      <DialogFooter>
        <Button
          variant="quiet"
          disabled={busy || expired}
          onClick={() => onDecision({ action: "deny" })}
        >
          Deny
        </Button>
        <Button
          variant="primary"
          disabled={busy || expired || !space}
          onClick={() => onDecision({ action: "approve", spaceId, access })}
        >
          {access === "read-only"
            ? "Approve read only"
            : "Approve read and write"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Review a one-time request from another app. A close never approves access. */
export function ConnectAgentDialog(props: ConnectAgentDialogProps) {
  const [typed, setTyped] = useState("");
  const code = typed.toUpperCase().replace(/[\s-]/g, "");
  const valid = /^[A-Z2-7]{12}$/.test(code);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !props.busy) props.onClose();
      }}
    >
      <DialogContent size="sm">
        {props.review ? (
          <AccessReview {...props} review={props.review} />
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (valid && !props.busy) props.onLookup(code);
            }}
          >
            <DialogHeader>
              <DialogTitle>Connect an agent</DialogTitle>
              <DialogDescription>
                Enter the code shown in your browser. Only continue if you
                started the connection.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <Field label="Connection code" error={props.error}>
                <Input
                  autoFocus
                  disabled={props.busy}
                  placeholder="XXXX-XXXX-XXXX"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={32}
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                />
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="quiet"
                disabled={props.busy}
                onClick={props.onClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={props.busy || !valid}
              >
                Review access
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
