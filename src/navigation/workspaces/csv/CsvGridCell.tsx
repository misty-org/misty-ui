// Ported from Orca components/editor/csv/grid/{CsvGridCell,CsvCellValue}.tsx.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { InlineLink } from "../../../controls/InlineLink";
import { Textarea } from "../../../controls/Textarea";
import { Text } from "../../../display/Text";
import { csvCellIsSelected } from "./csv_cell_selection";
import { csvSaveShortcut } from "./csv_grid_keyboard";
import type { CsvGridInteraction } from "./csv_grid_interaction";

// Repository data stays plain text unless the entire value is an unambiguous
// web URL. Never render a navigable href, load embedded content or run a scheme.
function linkTarget(value: string): string | undefined {
  if (value.length > 4096) return;
  const candidate = value.trim();
  if (
    !/^https?:\/\/[^/\\\s][^\\\s]*$/i.test(candidate) ||
    /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(
      candidate,
    )
  )
    return;
  try {
    const link = new URL(candidate);
    if (!link.username && !link.password && link.hostname) return link.href;
  } catch {
    return;
  }
}

function focusCellInput(node: HTMLTextAreaElement | null): void {
  node?.focus({ preventScroll: true });
}

export function CsvGridCell({
  value,
  row,
  column,
  id,
  header = false,
  interaction,
  onOpenUrl,
  focusGrid,
  children,
}: {
  value: string;
  row: number;
  column: number;
  id: string;
  header?: boolean;
  onOpenUrl?: (url: string) => void;
  interaction?: CsvGridInteraction;
  focusGrid: () => void;
  children?: React.ReactNode;
}): React.JSX.Element {
  const href = onOpenUrl && !header ? linkTarget(value) : undefined;
  const editing = interaction?.editing;
  const active =
    editing?.position.row === row && editing.position.column === column;
  return (
    <div
      id={id}
      role={header ? "columnheader" : interaction ? "gridcell" : "cell"}
      aria-colindex={column + 2}
      aria-label={header ? value : undefined}
      aria-selected={
        interaction
          ? csvCellIsSelected(interaction.selection, row, column)
          : undefined
      }
      data-active={
        interaction?.selection?.focus.row === row &&
        interaction.selection.focus.column === column
      }
      data-csv-row={row}
      data-csv-column={column}
      className={
        header
          ? "relative flex min-w-0 items-center border-b border-r  font-medium text-cream aria-selected:bg-control-hover data-[active=true]:bg-charcoal-active data-[active=true]:text-cream-bright"
          : "flex min-w-0 items-center overflow-hidden border-b border-r  text-cream aria-selected:bg-control-hover data-[active=true]:bg-charcoal-active data-[active=true]:text-cream-bright"
      }
      title={value}
      onDoubleClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('a,button,[role="separator"]')
        ) {
          return;
        }
        interaction?.edit(row, column);
      }}
    >
      {active && editing ? (
        <Textarea
          ref={focusCellInput}
          variant="composer"
          className="h-full min-h-0 flex-1 overflow-auto bg-charcoal-card px-2 font-mono text-meta"
          rows={1}
          aria-label={"Edit row " + (row + 1) + ", column " + (column + 1)}
          value={editing.value}
          onChange={(event) => interaction?.change(event.target.value)}
          onBlur={() => interaction?.commit()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing) {
              return;
            }
            if (csvSaveShortcut(event)) {
              event.preventDefault();
              if (!event.repeat) {
                interaction?.save();
              }
            } else if (event.key === "Escape") {
              event.preventDefault();
              interaction?.cancel();
              focusGrid();
            } else if (
              (event.key === "Enter" && !event.shiftKey) ||
              event.key === "Tab"
            ) {
              event.preventDefault();
              if (interaction?.commit()) {
                interaction.advance(
                  row,
                  column,
                  event.key === "Tab",
                  event.shiftKey,
                );
                focusGrid();
              }
            }
          }}
        />
      ) : (
        <div className="flex min-w-0 flex-1 items-center px-2">
          {href && onOpenUrl ? (
            <InlineLink
              className="min-w-0 truncate text-left focus-visible:bg-control-hover"
              title={href}
              onClick={(event) => {
                if (event.detail <= 1) onOpenUrl(href);
              }}
              onAuxClick={(event) => {
                if (event.button === 1) {
                  event.preventDefault();
                  onOpenUrl(href);
                }
              }}
            >
              {value}
            </InlineLink>
          ) : (
            <Text className="min-w-0 whitespace-pre" full>
              {value}
            </Text>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
