// Ported from Orca browser-pane/new-tab/BrowserNewTabPage and browser-new-tab-tile.
// Copyright (c) 2026 Lovecast Inc., MIT, see NOTICE.
import { Globe, History, Settings, X } from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";

export interface BrowserNewTabProps {
  engine: string;
  sites: readonly { title: string; url: string; host: string }[];
  onOpen(url: string): void;
  onRemove(url: string): void;
  onUndo?: () => void;
  onHistory?: () => void;
  onSettings(): void;
}

export function BrowserNewTab({
  engine,
  sites,
  onOpen,
  onRemove,
  onUndo,
  onHistory,
  onSettings,
}: BrowserNewTabProps) {
  return (
    <div className="@container/sites absolute inset-0 overflow-y-auto p-4">
      <div className="mx-auto flex min-w-0 max-w-2xl flex-col items-center gap-3 pt-8">
        <Surface
          tone="well"
          radius="full"
          className="grid size-12 place-items-center"
        >
          <Globe className="size-5" aria-hidden />
        </Surface>
        <Text size="page" weight="semibold">
          New tab
        </Text>
        <Text size="control" tone="muted" className="text-center" wrap>
          Search with {engine} or enter an address above.
        </Text>
        {sites.length > 0 && (
          <ul
            aria-label="Suggested sites"
            className="grid w-full min-w-0 grid-cols-2 gap-2 @lg/sites:grid-cols-4"
          >
            {sites.map((site) => (
              <li key={site.url} className="relative min-w-0">
                <Pressable
                  wash="row"
                  title={site.url}
                  onClick={() => onOpen(site.url)}
                  className="flex min-h-24 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2"
                >
                  <Globe className="size-4" aria-hidden />
                  <Text size="control" className="max-w-full">
                    {site.title || site.host}
                  </Text>
                  <Text size="meta" className="max-w-full" tone="muted">
                    {site.host}
                  </Text>
                </Pressable>
                <IconButton
                  className="absolute end-0 top-0"
                  size="sm"
                  label={
                    "Remove " + (site.title || site.host) + " from history"
                  }
                  onClick={() => onRemove(site.url)}
                >
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {onUndo && <Button onClick={onUndo}>Undo removal</Button>}
          {onHistory && (
            <Button variant="quiet" icon={History} onClick={onHistory}>
              History
            </Button>
          )}
          <Button variant="quiet" icon={Settings} onClick={onSettings}>
            Browser settings
          </Button>
        </div>
      </div>
    </div>
  );
}
