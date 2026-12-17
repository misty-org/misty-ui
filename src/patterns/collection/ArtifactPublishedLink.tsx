// Adapted from Orca 298e0587 components/artifacts/{ArtifactPublishedLinkPanel,
// ArtifactListRow,artifact-display-labels}. MIT © 2026 Lovecast Inc., see NOTICE.
import { Check, Clock3, Copy } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Field, FieldError } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { OptionSelect } from "../../controls/OptionSelect";
import { ListRow } from "../../display/ListRow";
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

const lifetimes = [
  { value: "3600", label: "1 hour" },
  { value: "86400", label: "1 day" },
  { value: "604800", label: "7 days" },
  { value: "2592000", label: "30 days" },
  { value: "0", label: "No expiration" },
];

export function ArtifactLinkLifetime({
  value,
  disabled,
  onChange,
}: {
  value?: number;
  disabled?: boolean;
  onChange(seconds: number): void;
}) {
  return (
    <Field label="Link expires">
      <OptionSelect
        aria-label="Link expires"
        placeholder="Choose a new duration"
        value={value === undefined ? "" : String(value)}
        options={lifetimes}
        disabled={disabled}
        onValueChange={(next) => {
          if (lifetimes.some((item) => item.value === next))
            onChange(Number(next));
        }}
      />
    </Field>
  );
}

/** Display the supplied expiration only. The host decides whether access is still allowed. */
export function formatArtifactExpiry(
  expiresAt?: string | null,
  now = Date.now(),
) {
  if (expiresAt == null) return "No expiration";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "Expiration unknown";
  if (date.getTime() <= now) return "Link expired";
  return (
    "Expires " +
    date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
  );
}

type LinkProps = {
  label: string;
  disabled?: boolean;
  onCopy(): Promise<void>;
};

export function ArtifactCopyLink({ label, disabled, onCopy }: LinkProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(timer.current);
    };
  }, []);
  async function copy() {
    let success = false;
    try {
      await onCopy();
      success = true;
    } catch {
      /* Never display raw clipboard or request errors. */
    }
    if (!mounted.current) return;
    setCopied(success);
    setFailed(!success);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setCopied(false);
        setFailed(false);
      },
      success ? 1500 : 4000,
    );
  }
  return (
    <>
      <IconButton
        label={
          copied
            ? "Private link copied"
            : failed
              ? "Copy failed. Try again"
              : "Copy private link for " + label
        }
        disabled={disabled}
        onClick={() => void copy()}
        variant={failed ? "danger" : "quiet"}
      >
        {copied ? <Check /> : <Copy />}
      </IconButton>
      <span className="sr-only" role="status">
        {copied
          ? "Private link copied"
          : failed
            ? "Couldn’t copy the private link"
            : ""}
      </span>
    </>
  );
}

export function ArtifactPublishedLink({
  label,
  access,
  expiresAt,
  disabled,
  onCopy,
  onChangeExpiry,
  onRevoke,
}: LinkProps & {
  access: string;
  expiresAt?: string | null;
  onChangeExpiry(seconds: number): Promise<void>;
  onRevoke(): void;
}) {
  const [open, setOpen] = useState(false);
  const [ttl, setTTL] = useState<number>();
  const [saving, save] = useState(false);
  const [error, fail] = useState("");
  function show() {
    setTTL(undefined);
    fail("");
    setOpen(true);
  }
  async function change() {
    if (ttl === undefined || saving || disabled) return;
    save(true);
    fail("");
    try {
      await onChangeExpiry(ttl);
      setOpen(false);
    } catch {
      fail(
        "Couldn’t confirm the change. Check access and refresh before trying again.",
      );
    } finally {
      save(false);
    }
  }
  return (
    <>
      <ListRow
        label={label}
        description={access + ". " + formatArtifactExpiry(expiresAt)}
        onOpen={show}
        disabled={disabled || saving}
        trailing={
          <div className="flex items-center gap-1">
            <ArtifactCopyLink
              label={label}
              disabled={disabled || saving}
              onCopy={onCopy}
            />
            <IconButton
              label={"Edit expiration for " + label}
              disabled={disabled || saving}
              onClick={show}
            >
              <Clock3 />
            </IconButton>
            <Button
              size="sm"
              variant="danger"
              disabled={disabled || saving}
              onClick={onRevoke}
            >
              Revoke
            </Button>
          </div>
        }
      />
      {open && (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!saving) setOpen(next);
          }}
        >
          <DialogContent size="sm" layout="scroll">
            <DialogHeader>
              <DialogTitle>Change link expiration</DialogTitle>
              <DialogDescription>
                {label} can view and download this file. {access}.{" "}
                {formatArtifactExpiry(expiresAt)}.
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-2">
              <ArtifactLinkLifetime
                value={ttl}
                disabled={saving || disabled}
                onChange={setTTL}
              />
              <Text tone="muted" size="meta" wrap>
                {ttl === 0
                  ? "Access will continue until you revoke it."
                  : "The new duration starts when you save. Downloaded copies will remain."}
              </Text>
              <FieldError message={error} />
            </DialogBody>
            <DialogFooter>
              <Button
                variant="quiet"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={
                  saving ||
                  disabled ||
                  ttl === undefined ||
                  (ttl === 0 && !expiresAt) ||
                  !!error
                }
                onClick={() => void change()}
              >
                {ttl === 0 ? "Remove expiration" : "Save expiration"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
