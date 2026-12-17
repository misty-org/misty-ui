// T3 Code 3230a8a3 SecretRequestCard.tsx and client-runtime/secretRequest.ts.
// Reference-only, local, single-value review. No links, typed secrets, file
// delivery or silent sharing. An explicit second action returns status only.
import { useLayoutEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "../controls/Button";
import { FieldError } from "../controls/Field";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import {
  OnePasswordReference,
  isOnePasswordReference,
  isOnePasswordAccount,
  type OnePasswordCheck,
} from "./OnePasswordReference";

export function SecretRequestCard({
  label,
  agent,
  onCheck,
  onDecline,
  onConfirm,
}: {
  label: string;
  agent: string;
  onCheck(reference: string, account?: string): Promise<OnePasswordCheck>;
  onDecline(): Promise<void>;
  onConfirm(): Promise<void>;
}) {
  const busy = useRef(false);
  const mounted = useRef(false);
  const [review, setReview] = useState(false);
  const [account, setAccount] = useState("");
  const [reference, setReference] = useState("");
  const [state, setState] = useState<"checking" | "declining" | "confirming">();
  const [status, setStatus] = useState<OnePasswordCheck>();
  const [error, setError] = useState("");
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const submit = async (action: "checking" | "declining" | "confirming") => {
    if (busy.current || !mounted.current) return;
    if (
      action === "checking" &&
      (!isOnePasswordReference(reference) ||
        (account && !isOnePasswordAccount(account)))
    )
      return;
    if (action === "confirming" && (!review || status !== "ready")) return;
    busy.current = true;
    setState(action);
    setError("");
    try {
      if (action === "checking") {
        setStatus(undefined);
        const result = account
          ? await onCheck(reference, account)
          : await onCheck(reference);
        if (mounted.current) setStatus(result);
      } else if (action === "confirming") await onConfirm();
      else await onDecline();
    } catch {
      if (mounted.current) {
        setError(
          "Couldn’t confirm this request. Check the active account and private conversation.",
        );
        setStatus(undefined);
      }
    } finally {
      busy.current = false;
      if (mounted.current) setState(undefined);
    }
  };
  const decline = (
    <Button
      variant="quiet"
      disabled={!!state}
      onClick={() => void submit("declining")}
    >
      Decline
    </Button>
  );
  const close = () => {
    if (busy.current) return;
    setStatus(undefined);
    setAccount("");
    setReference("");
    setReview(false);
    setError("");
  };
  return (
    <>
      <div
        role="group"
        aria-label="Private availability check"
        className="flex min-w-0 flex-wrap items-center gap-2 px-2 py-1"
      >
        <LockKeyhole aria-hidden />
        <Text size="control" className="min-w-0 flex-1" wrap>
          {agent} asks if {label} is available
        </Text>
        {decline}
        <Button disabled={!!state} onClick={() => setReview(true)}>
          Review privately
        </Button>
        {!review && <FieldError message={error} />}
      </div>
      {review && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) close();
          }}
        >
          <DialogContent size="md" layout="scroll">
            <DialogHeader>
              <DialogTitle>Check {label} availability</DialogTitle>
            </DialogHeader>
            <DialogBody className="grid gap-3">
              <Text wrap>
                {agent} can learn only that a check succeeded, and only if you
                confirm. The credential and reference stay private. This grants
                no access.
              </Text>
              <OnePasswordReference
                reference={reference}
                account={account}
                onAccountChange={(value) => {
                  setStatus(undefined);
                  setAccount(value);
                  setError("");
                }}
                disabled={!!state}
                checking={state === "checking"}
                status={status}
                onChange={(value) => {
                  setStatus(undefined);
                  setReference(value);
                  setError("");
                }}
                onCheck={() => void submit("checking")}
              />
              <Text size="meta" wrap tone="muted">
                This request closes when the run stops or after two minutes.
              </Text>
              <FieldError message={error} />
            </DialogBody>
            <DialogFooter>
              {decline}
              <Button disabled={!!state} onClick={close}>
                Back
              </Button>
              <Button
                disabled={!!state || status !== "ready"}
                variant="primary"
                onClick={() => void submit("confirming")}
              >
                Share availability only
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
