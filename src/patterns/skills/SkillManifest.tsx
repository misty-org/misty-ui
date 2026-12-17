// Adapted from Orca skills/catalog/SkillDetailDialog.tsx, 298e0587. MIT © 2026 Lovecast Inc.
import { Fragment, useState } from "react";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { manifestSummary } from "./skill_manifest";

export function ManifestSource({ source }: { source: string }) {
  return (
    <Text
      as="div"
      aria-label="SKILL.md source"
      size="meta"
      wrap
      className="max-h-80 select-text overflow-y-auto whitespace-pre-wrap rounded-md border border-charcoal-border bg-charcoal-card p-3 font-mono"
    >
      {source}
    </Text>
  );
}

function SkillManifest({ source }: { source: string }) {
  const fields = manifestSummary(source);
  return (
    <div className="grid min-w-0 gap-3">
      <Text as="p" size="meta" tone="muted" wrap>
        Check tools, hooks and shell commands before using this skill. This
        preview runs nothing.
      </Text>
      {fields.length > 0 && (
        <dl className="grid min-w-0 grid-cols-[minmax(0,35%)_minmax(0,1fr)] gap-x-4 gap-y-2 text-caption">
          {fields.map(({ label, value }) => (
            <Fragment key={label}>
              <dt className="break-words text-cream-muted">{label}</dt>
              <dd className="break-words">{value}</dd>
            </Fragment>
          ))}
        </dl>
      )}
      <ManifestSource source={source} />
    </div>
  );
}

export function SkillSourcePreview({
  onRead,
}: {
  onRead: () => Promise<string>;
}) {
  const [source, setSource] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function read() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const value = await onRead();
      if (typeof value !== "string") throw new Error();
      setSource(value);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  if (source !== undefined) return <SkillManifest source={source} />;
  if (busy) return <PaneLoading row label="Reading SKILL.md" />;
  return (
    <div className="space-y-2">
      {failed && (
        <Text role="alert" size="meta" tone="danger" wrap>
          Couldn’t read this local file. Refresh Skills and verify the workspace
          is still linked.
        </Text>
      )}
      <Button size="sm" onClick={() => void read()}>
        Review SKILL.md
      </Button>
    </div>
  );
}
