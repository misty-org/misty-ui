import { Search, X } from "lucide-react";
import { useCallback, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { RowTools } from "../controls/RowTools";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { Dialog, DialogContent, DialogTitle } from "../overlays/Dialog";

/** One page, tab or search offered by the panel, by its title alone. */
export interface BrowserSearchRow {
  id: string;
  label: string;
  icon: ReactNode;
  /** Offers a button that forgets it. */
  removable?: boolean;
}

/** The address field the panel opens over. */
export interface BrowserSearchAnchor {
  left: number;
  top: number;
  width: number;
}

const anchoredWidth = 440;
const margin = 8;

function over(anchor: BrowserSearchAnchor) {
  const width = Math.min(Math.max(anchor.width, anchoredWidth), window.innerWidth - 2 * margin);
  const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin));
  return { marginLeft: left, marginTop: anchor.top, width };
}

/**
 * Where an address or a search is typed. It opens over the sidebar's address field and runs on
 * across the page, or in the middle of the window for a new tab.
 */
export function BrowserSearchPanel({
  open,
  anchor,
  engine,
  value,
  onChange,
  onKeyDown,
  rows,
  selected,
  onSelect,
  onChoose,
  onRemove,
  onClose,
}: {
  open: boolean;
  /** Leave it out to open in the middle of the window. */
  anchor?: BrowserSearchAnchor | null;
  /** The search engine's name. */
  engine: string;
  value: string;
  onChange(value: string): void;
  onKeyDown(event: KeyboardEvent<HTMLInputElement>): void;
  rows: readonly BrowserSearchRow[];
  selected: number;
  onSelect(index: number): void;
  onChoose(id: string): void;
  onRemove(id: string): void;
  onClose(): void;
}) {
  const field = useRef<HTMLInputElement | null>(null);
  const selectAll = useCallback((node: HTMLInputElement | null) => {
    field.current = node;
    if (!node) return;
    node.focus();
    node.select();
    requestAnimationFrame(() => {
      if (field.current === node) {
        node.focus();
        node.select();
      }
    });
  }, []);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        hideClose
        size="md"
        placement="top"
        backdrop={!anchor}
        aria-describedby={undefined}
        style={anchor ? over(anchor) : undefined}
        className={cn("gap-0 overflow-hidden p-0", anchor && "max-w-none")}
      >
        <DialogTitle className="sr-only">Search or enter a URL</DialogTitle>
        <div className="flex items-center gap-3 border-b-[length:var(--hairline)] border-charcoal-border-strong px-4 py-3">
          <Search aria-hidden className="size-4 flex-none text-cream-muted" />
          <input
            ref={selectAll}
            autoFocus
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-label="Search or enter a URL"
            placeholder={`Search ${engine} or enter a URL`}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent text-body text-cream-bright outline-none placeholder:text-cream-muted"
          />
        </div>
        {rows.length ? (
          <ul role="listbox" aria-label="Search results" className="max-h-[360px] space-y-0.5 overflow-y-auto p-1.5">
            {rows.map((row, index) => (
              <li
                key={row.id}
                role="option"
                aria-selected={index === selected}
                onMouseEnter={() => onSelect(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChoose(row.id);
                }}
                className={cn(
                  "group/row flex h-9 cursor-default items-center gap-3 rounded-lg px-3 text-control text-cream-bright",
                  index === selected && "bg-control-active",
                )}
              >
                <span
                  aria-hidden
                  className="grid size-4 flex-none place-items-center text-cream-muted [&_img]:size-4 [&_svg]:size-4"
                >
                  {row.icon}
                </span>
                <OverflowFadeText className="min-w-0 flex-1">{row.label}</OverflowFadeText>
                {row.removable ? (
                  <RowTools reveal="hover">
                    <IconButton
                      size="sm"
                      label={`Remove ${row.label} from history`}
                      tabIndex={-1}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        onRemove(row.id);
                      }}
                    >
                      <X />
                    </IconButton>
                  </RowTools>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
