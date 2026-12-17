// Adapted from T3 Code GuestShareControls.tsx (3230a8a3, MIT © 2026 T3 Tools Inc.).
// The owner reviews the exact scope first. A bearer URL never enters the rendered tree.
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

const accessOptions = [
  { value: "read", label: "Read only" },
  { value: "comment", label: "Read and comment" },
] as const;
const lifetimeOptions = [
  { value: "3600", label: "1 hour" },
  { value: "86400", label: "1 day" },
  { value: "604800", label: "7 days" },
  { value: "2592000", label: "30 days" },
] as const;
export interface GuestLinkOptions {
  label: string;
  scope: "read" | "comment";
  expiresInSeconds: number;
}
export interface GuestLinkSummary {
  id: string;
  label: string;
  scope: GuestLinkOptions["scope"];
  expiry: string;
  status: "Active" | "Revoked" | "Expired" | "Used up";
  uses: number;
  canRevoke: boolean;
}
export interface GuestLinksDialogProps {
  spaceName: string;
  threadName: string;
  administrator: boolean;
  enabled?: boolean;
  links: readonly GuestLinkSummary[];
  freshId?: string;
  copied?: boolean;
  busy?: "checking" | "saving" | "copying";
  error?: string;
  onClose(): void;
  onRefresh(): void;
  onCopy(): void;
  onCreate(options: GuestLinkOptions): Promise<boolean>;
  onRevoke(id: string): Promise<boolean>;
  onEnabledChange(enabled: boolean): Promise<boolean>;
}
type Review =
  | { kind: "create" }
  | { kind: "revoke"; link: GuestLinkSummary }
  | { kind: "enable" | "disable" };
const access = (scope: GuestLinkOptions["scope"]) =>
  scope === "comment" ? "Read and comment" : "Read only";

function Entry({
  link,
  busy,
  onReview,
}: {
  link: GuestLinkSummary;
  busy: boolean;
  onReview(): void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 border-t border-charcoal-border py-2">
      <div className="grid min-w-0 flex-1 basis-44 gap-1">
        <Text wrap weight="medium" className="wrap-anywhere">
          {link.label}
        </Text>
        <Text wrap size="meta" tone="muted">
          {access(link.scope)} / {link.status}
        </Text>
        <Text wrap size="meta" tone="muted">
          {link.expiry}
        </Text>
        <Text wrap size="meta" tone="muted">
          {link.uses === 1 ? "1 guest entry" : link.uses + " guest entries"}
        </Text>
      </div>
      {link.canRevoke && link.status === "Active" && (
        <Button
          variant="secondary"
          disabled={busy}
          aria-label={"Revoke " + link.label}
          onClick={onReview}
        >
          Revoke
        </Button>
      )}
    </div>
  );
}

const exposure =
  "Anyone with the link can read past and future prompts, completed replies and comments in this thread. Files, tools and agent controls stay private.";
export function GuestLinksDialog(props: GuestLinksDialogProps) {
  const [draft, setDraft] = useState<GuestLinkOptions>({
    label: "",
    scope: "read",
    expiresInSeconds: 3600,
  });
  const [review, setReview] = useState<Review>();
  const back = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pending = !!props.busy;
  const saving = props.busy === "saving";
  const label = draft.label.trim();
  const tooLong = new TextEncoder().encode(label).length > 120;
  const fresh = props.links.find(
    (link) => link.id === props.freshId && link.status === "Active",
  );
  const lifetime = lifetimeOptions.find(
    (option) => option.value === String(draft.expiresInSeconds),
  );
  useLayoutEffect(() => {
    if (body.current?.parentElement) body.current.parentElement.scrollTop = 0;
    if (review) back.current?.focus();
  }, [review, props.freshId, props.error]);

  const confirm = async () => {
    if (!review || pending) return;
    const ok =
      review.kind === "create"
        ? await props.onCreate({ ...draft, label })
        : review.kind === "revoke"
          ? await props.onRevoke(review.link.id)
          : await props.onEnabledChange(review.kind === "enable");
    if (ok && review.kind === "create")
      setDraft({ label: "", scope: "read", expiresInSeconds: 3600 });
    setReview(undefined);
  };
  const action =
    review?.kind === "create"
      ? "Create link"
      : review?.kind === "revoke"
        ? "Revoke link"
        : review?.kind === "enable"
          ? "Enable links"
          : "Disable links";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) props.onClose();
      }}
    >
      <DialogContent
        layout="scroll"
        hideClose={saving}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          back.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (saving || review) {
            event.preventDefault();
            if (!saving) setReview(undefined);
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {review ? "Review guest access" : "Share with guest"}
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {props.spaceName} / {props.threadName}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div ref={body} className="grid min-w-0 gap-3">
            {props.error && (
              <Text role="alert" tone="danger" wrap>
                {props.error}
              </Text>
            )}
            {props.busy && (
              <PaneLoading
                row
                label={
                  saving
                    ? "Updating guest access"
                    : props.busy === "copying"
                      ? "Copying guest link"
                      : "Checking guest access"
                }
              />
            )}
            {review ? (
              review.kind === "create" ? (
                <>
                  <Text weight="medium" wrap>
                    {access(draft.scope)} for {lifetime?.label}
                  </Text>
                  {label && (
                    <Text wrap className="wrap-anywhere">
                      {label}
                    </Text>
                  )}
                  <Text wrap>{exposure}</Text>
                  {draft.scope === "comment" && (
                    <Text wrap>
                      Guests can add comments visible to thread members and
                      other guests. Attached text files are visible to thread
                      members. Comments never start an agent.
                    </Text>
                  )}
                  <Text tone="muted" wrap>
                    Creating a link sends nothing. Copy it before you close this
                    dialog. Each visit lasts up to one hour and ends sooner if
                    the link expires or is revoked.
                  </Text>
                </>
              ) : review.kind === "revoke" ? (
                <>
                  <Text weight="medium" wrap className="wrap-anywhere">
                    {review.link.label}
                  </Text>
                  <Text wrap>
                    Revoking this link immediately ends access for everyone
                    using it. Messages and comments stay in the thread.
                  </Text>
                </>
              ) : review.kind === "disable" ? (
                <>
                  <Text weight="medium" wrap>
                    Disable guest links for the entire Space?
                  </Text>
                  <Text wrap>
                    This permanently revokes all browser guest links in this
                    Space, including links for other threads. Existing comments
                    stay in place.
                  </Text>
                </>
              ) : (
                <>
                  <Text weight="medium" wrap>
                    Enable guest links for the entire Space?
                  </Text>
                  <Text wrap>
                    Eligible thread owners and administrators can create guest
                    links in this Space. This change creates no links.
                  </Text>
                </>
              )
            ) : (
              <>
                {props.enabled === undefined ? (
                  !pending && (
                    <Button onClick={props.onRefresh}>Try again</Button>
                  )
                ) : (
                  <>
                    {fresh && props.enabled ? (
                      <>
                        <Text role="status" weight="medium" wrap>
                          {props.copied
                            ? "Guest link copied"
                            : "Guest link ready"}
                        </Text>
                        <Text tone="muted" wrap>
                          Copy this link before closing. You can revoke it here
                          later.
                        </Text>
                        <Button
                          variant="primary"
                          disabled={pending}
                          onClick={props.onCopy}
                        >
                          {props.copied ? "Copy again" : "Copy guest link"}
                        </Button>
                      </>
                    ) : props.enabled ? (
                      <>
                        <Text wrap>{exposure}</Text>
                        <Field label="Guest access">
                          <OptionSelect
                            aria-label="Guest access"
                            disabled={pending}
                            value={draft.scope}
                            options={accessOptions}
                            onValueChange={(scope) =>
                              setDraft({
                                ...draft,
                                scope: scope === "comment" ? "comment" : "read",
                              })
                            }
                          />
                        </Field>
                        <Field label="Expires after">
                          <OptionSelect
                            aria-label="Expires after"
                            disabled={pending}
                            value={String(draft.expiresInSeconds)}
                            options={lifetimeOptions}
                            onValueChange={(value) =>
                              setDraft({
                                ...draft,
                                expiresInSeconds: Number(value),
                              })
                            }
                          />
                        </Field>
                        <Field
                          label="Link name (optional)"
                          error={
                            tooLong
                              ? "Use a shorter name for this link."
                              : undefined
                          }
                        >
                          <Input
                            aria-label="Link name (optional)"
                            autoComplete="off"
                            value={draft.label}
                            maxLength={120}
                            disabled={pending}
                            aria-invalid={tooLong || undefined}
                            onChange={(event) =>
                              setDraft({ ...draft, label: event.target.value })
                            }
                          />
                        </Field>
                        <Button
                          variant="primary"
                          disabled={pending || tooLong || !lifetime}
                          onClick={() => setReview({ kind: "create" })}
                        >
                          Review link
                        </Button>
                      </>
                    ) : (
                      <Text wrap>
                        Guest links are off for this Space.
                        {!props.administrator &&
                          " A Space administrator can enable them."}
                      </Text>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Text weight="medium" wrap>
                        Thread links
                      </Text>
                      <Button
                        variant="quiet"
                        disabled={pending}
                        onClick={props.onRefresh}
                      >
                        Refresh
                      </Button>
                    </div>
                    {props.links.length === 0 && (
                      <Text tone="muted" wrap>
                        No guest links for this thread.
                      </Text>
                    )}
                    {props.links.map((link) => (
                      <Entry
                        key={link.id}
                        link={link}
                        busy={pending}
                        onReview={() => setReview({ kind: "revoke", link })}
                      />
                    ))}
                    {props.administrator && (
                      <Button
                        disabled={pending}
                        variant="secondary"
                        onClick={() =>
                          setReview({
                            kind: props.enabled ? "disable" : "enable",
                          })
                        }
                      >
                        {props.enabled
                          ? "Disable links for Space"
                          : "Enable links for Space"}
                      </Button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </DialogBody>
        <DialogFooter className="flex-wrap">
          <Button
            variant="quiet"
            ref={back}
            disabled={saving}
            onClick={() => (review ? setReview(undefined) : props.onClose())}
          >
            {review ? "Back" : "Done"}
          </Button>
          {review && (
            <Button
              disabled={pending}
              variant={
                review.kind === "disable" || review.kind === "revoke"
                  ? "danger"
                  : "primary"
              }
              onClick={() => void confirm()}
            >
              {action}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
