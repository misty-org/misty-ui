import { ChevronDown, ChevronRight, ExternalLink, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  filterThirdPartyLicenseEntries,
  thirdPartyLicenseEntryKey,
  type ThirdPartyLicenseEntry,
} from "./license_entries";

export {
  thirdPartyLicenseEntryKey,
  type ThirdPartyLicenseEntry,
  type ThirdPartyLicenseManifest,
} from "./license_entries";

const pageSize = 40;
export interface OpenSourceLicensesProps {
  entries?: readonly ThirdPartyLicenseEntry[];
  error?: string;
  onRetry: () => void;
  onSource: (url: string) => void;
  onClose: () => void;
}

export function OpenSourceLicenses({
  entries,
  error,
  onRetry,
  onSource,
  onClose,
}: OpenSourceLicensesProps) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const [openEntryKey, setOpenEntryKey] = useState<string | null>(null);
  const filtered = useMemo(
    () => filterThirdPartyLicenseEntries(entries ?? [], query),
    [entries, query],
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="xl" tone="page" layout="scroll">
        <DialogHeader>
          <DialogTitle>Open-source licenses</DialogTitle>
          <DialogDescription className="sr-only">
            Explore bundled notices by name, license, version or bundle.
          </DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 gap-2 border-b border-charcoal-border px-4 py-3">
          <Text size="meta" tone="muted" wrap>
            Misty, created by Matthew Chen (https://github.com/misty-org/misty)
          </Text>
          <div className="flex min-w-0 items-center gap-3">
            <SearchField
              placeholder="Search licenses"
              aria-label="Search open-source licenses"
              containerClassName="min-w-0 flex-1"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(pageSize);
                setOpenEntryKey(null);
              }}
            />
            {entries && (
              <Text role="status" size="meta" tone="muted" className="tabular-nums">
                {filtered.length === entries.length
                  ? entries.length + " notices"
                  : filtered.length + " of " + entries.length}
              </Text>
            )}
          </div>
        </div>
        <DialogBody>
          <div className="@container/notices grid min-w-0 gap-1 px-2 py-2">
            {error ? (
              <div className="flex flex-wrap items-center gap-2 px-2">
                <Text role="alert" size="body" tone="danger" wrap>
                  {error}
                </Text>
                <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>
                  Retry
                </Button>
              </div>
            ) : !entries ? (
              <Text role="status" className="p-2">
                Loading notices…
              </Text>
            ) : filtered.length === 0 ? (
              <Text size="body" className="p-2" wrap>
                No licenses match that search.
              </Text>
            ) : (
              filtered.slice(0, limit).map((entry) => {
                const key = thirdPartyLicenseEntryKey(entry);
                const open = key === openEntryKey;
                const title = [entry.name, entry.version].filter(Boolean).join(" ");
                const source = entry.sourceUrl;
                return (
                  <article className="min-w-0" key={key}>
                    <div className="flex min-w-0 items-center gap-1">
                      <Button
                        variant="quiet"
                        justify="start"
                        className="flex-1"
                        fill
                        shrink
                        aria-expanded={open}
                        aria-label={title}
                        icon={open ? ChevronDown : ChevronRight}
                        onClick={() => setOpenEntryKey(open ? null : key)}
                      >
                        <Text className="min-w-0 flex-1 text-left">{title}</Text>
                        <Text
                          className="hidden max-w-2/5 @md/notices:block"
                          tone="muted"
                          size="meta"
                        >
                          {entry.license} / {entry.bundles.join(", ")}
                        </Text>
                      </Button>
                      {source && (
                        <IconButton
                          label={"View project source for " + title}
                          onClick={() => onSource(source)}
                        >
                          <ExternalLink />
                        </IconButton>
                      )}
                    </div>
                    {open && (
                      <div className="grid min-w-0 gap-2 px-3 py-3">
                        <Text weight="medium" size="body" wrap>
                          {title}
                        </Text>
                        <Text tone="muted" size="meta" wrap>
                          {entry.license} / {entry.bundles.join(", ")}
                        </Text>
                        <pre className="m-0 min-w-0 select-text font-mono text-meta whitespace-pre-wrap text-cream [overflow-wrap:anywhere]">
                          {entry.noticeText}
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })
            )}
            {filtered.length > limit && (
              <Button
                variant="secondary"
                className="justify-self-center"
                onClick={() => setLimit(limit + pageSize)}
              >
                Show more notices
              </Button>
            )}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
