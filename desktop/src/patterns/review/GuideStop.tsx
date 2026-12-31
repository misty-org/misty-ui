import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { ListRow } from "../../display/ListRow";
import { excerptRows, firstChange, guideRows } from "@misty-ui/shared/patterns/review/guideExcerpts";
import {
  noteMarker,
  type GuideFile,
  type GuideExcerpt,
  type GuideStop as Stop,
} from "@misty-ui/shared/patterns/review/reviewGuide";

function GuideCode({
  file,
  excerpt,
  stop,
  open,
}: {
  file: GuideFile;
  excerpt?: GuideExcerpt;
  stop: Stop;
  open(path: string): void;
}) {
  const rows = useMemo(() => {
    const all = guideRows(file);
    return excerpt ? excerptRows(all, excerpt) : firstChange(all);
  }, [file, excerpt]);
  // A paired replacement may include a long deleted block. Prefer the full
  // file when the entire quotation cannot be shown, never clip a cited line.
  const preview =
    rows.length > 0 &&
    rows.length <= 80 &&
    rows.every((row) => row.text.length <= 4096);
  return (
    <section className="grid min-w-0 gap-2">
      {excerpt?.caption && (
        <Text size="control" wrap>
          {excerpt.caption}
        </Text>
      )}
      <ListRow
        label={file.path}
        onOpen={() => open(file.path)}
        trailing={<ArrowUpRight aria-hidden className="size-4" />}
        description={`Open file diff   +${file.added} −${file.removed}`}
      />
      {preview ? (
        <div
          className="min-w-0 overflow-x-auto rounded-md border py-1 font-mono"
          translate="no"
        >
          {rows.map((row, index) => {
            const line = excerpt?.side === "old" ? row.oldLine : row.newLine;
            const markers = stop.notes
              .map((note, i) =>
                note.path === file.path && line === note.line
                  ? noteMarker(i)
                  : "",
              )
              .filter(Boolean);
            return (
              <div key={index} className="flex min-w-max gap-2 px-2">
                <Text
                  bare
                  className="w-6 shrink-0 text-right"
                  size="caption"
                  tone="muted"
                >
                  {markers.join(",")}
                </Text>
                <Text
                  bare
                  className="min-w-10 shrink-0 text-right tabular-nums"
                  size="caption"
                  tone="muted"
                >
                  {row.oldLine}
                </Text>
                <Text
                  bare
                  className="min-w-10 shrink-0 text-right tabular-nums"
                  size="caption"
                  tone="muted"
                >
                  {row.newLine}
                </Text>
                <Text
                  bare
                  size="meta"
                  className="whitespace-pre"
                  tone={
                    row.kind === "addition"
                      ? "added"
                      : row.kind === "deletion"
                        ? "removed"
                        : "default"
                  }
                >
                  {row.kind === "addition"
                    ? "+"
                    : row.kind === "deletion"
                      ? "-"
                      : " "}
                  {row.text.replace(/\r?\n$/, "")}
                </Text>
              </div>
            );
          })}
        </div>
      ) : (
        <Text size="meta" tone="muted" wrap>
          No short text excerpt. Open the file diff for details.
        </Text>
      )}
    </section>
  );
}

export function GuideStop({
  stop,
  files,
  open,
  ask,
}: {
  stop: Stop;
  files: ReadonlyMap<string, GuideFile>;
  open(path: string): void;
  ask?: (question: string) => void;
}) {
  const [limit, show] = useState(30);
  return (
    <article className="grid min-w-0 content-start gap-3">
      <Text size="title" weight="semibold" wrap>
        {stop.title}
      </Text>
      {stop.summary && (
        <Text size="control" className="whitespace-pre-wrap" wrap>
          {stop.summary}
        </Text>
      )}
      {stop.attention && (
        <div className="grid min-w-0 gap-1 border-l-2 pl-3">
          <Text size="control" weight="medium">
            {stop.attention.label}
          </Text>
          <Text size="control" wrap>
            {stop.attention.note}
          </Text>
        </div>
      )}
      {stop.excerpts.map((excerpt, index) => (
        <GuideCode
          key={index}
          excerpt={excerpt}
          stop={stop}
          file={files.get(excerpt.path)!}
          open={open}
        />
      ))}
      {stop.notes.map((note, index) => (
        <div key={index} className="grid min-w-0 gap-1">
          <Text size="control" weight="medium" wrap>
            {noteMarker(index)}. {note.title}
          </Text>
          <Text size="meta" tone="muted" wrap>
            {note.path} L{note.line}
          </Text>
          {note.body && (
            <Text size="control" wrap>
              {note.body}
            </Text>
          )}
        </div>
      ))}
      {stop.files.slice(0, limit).map((item) => (
        <div key={item.path} className="grid min-w-0 gap-1">
          {item.note && (
            <Text size="control" wrap>
              {item.note}
            </Text>
          )}
          {stop.files.length === 1 && !stop.excerpts.length ? (
            <GuideCode stop={stop} file={files.get(item.path)!} open={open} />
          ) : (
            <ListRow
              label={item.path}
              onOpen={() => open(item.path)}
              description="Open file diff"
            />
          )}
        </div>
      ))}
      {stop.files.length > limit && (
        <Button
          variant="quiet"
          className="justify-self-center"
          onClick={() => show(limit + 30)}
        >
          Show more files
        </Button>
      )}
      {stop.questions.map((q, i) => (
        <div
          key={i}
          className="flex min-w-0 flex-wrap items-center gap-2 border-t pt-2"
        >
          <Text size="control" className="min-w-0 flex-1 basis-48" wrap>
            {q}
          </Text>
          {ask && (
            <Button variant="secondary" onClick={() => ask(q)}>
              Draft question
            </Button>
          )}
        </div>
      ))}
    </article>
  );
}
