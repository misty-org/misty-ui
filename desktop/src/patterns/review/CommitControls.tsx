import { Upload, X } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";

/** Keep the existing log visible while paging or retrying an older page. */
export function CommitHistoryMore({
  loading,
  error,
  onLoad,
}: {
  loading: boolean;
  error?: string | null;
  onLoad(): void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 p-2">
      {error && (
        <Text size="meta" tone="danger" wrap>
          {error}
        </Text>
      )}
      <Button
        variant="quiet"
        size="sm"
        className="self-center"
        disabled={loading}
        aria-busy={loading}
        onClick={onLoad}
      >
        {loading
          ? "Loading commits…"
          : error
            ? "Retry loading commits"
            : "Load older commits"}
      </Button>
    </div>
  );
}

/** A local commit exists. Recovery can only push the current branch. */
export function CommitPushNotice({
  detail,
  busy,
  onPush,
  onDismiss,
}: {
  detail: string;
  busy: boolean;
  onPush(): void;
  onDismiss(): void;
}) {
  return (
    <div
      role="alert"
      className="flex min-w-0 flex-col gap-1 border-b border-edge p-2"
    >
      <div className="flex min-w-0 items-center justify-between gap-1">
        <Text size="control" weight="medium" wrap>
          Committed locally. Push failed.
        </Text>
        <IconButton size="sm" label="Dismiss push error" onClick={onDismiss}>
          <X />
        </IconButton>
      </div>
      <div className="max-h-24 overflow-y-auto [overflow-wrap:anywhere]">
        <Text size="meta" tone="muted" wrap>
          {detail}
        </Text>
      </div>
      <Button
        className="self-start"
        variant="secondary"
        size="sm"
        icon={Upload}
        disabled={busy}
        onClick={onPush}
      >
        Push branch
      </Button>
    </div>
  );
}
