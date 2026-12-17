// Adapted from T3 Code 3230a8a3 GuideTour.tsx, GuideRail.tsx and guideRunStore.ts.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { ChevronDown, ChevronUp, Check } from "lucide-react";
import { useState, useRef, useMemo, useEffect } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import { ListRow } from "../../display/ListRow";
import {
  Dialog,
  DialogHeader,
  DialogContent,
  DialogBody,
  DialogTitle,
  DialogFooter,
} from "../../overlays/Dialog";
import { GuideStop } from "./GuideStop";
import {
  fileTour,
  parseGuide,
  stepTourPosition,
  stopFilePaths,
  type GuideStop as Stop,
  type GuideFile,
  type GuideReference,
} from "./review_guide";

export interface ReviewGuideOptions {
  disabled?: boolean;
  reference?: GuideReference;
  requested?: boolean;
  consume?(): void;
  ask?(question: string): void;
}
type Props = {
  files: readonly GuideFile[];
  select(path: string): void;
  guide?: ReviewGuideOptions;
};

function ImportGuide({
  reference,
  files,
  apply,
  back,
}: {
  reference: GuideReference;
  files: readonly GuideFile[];
  apply(stops: Stop[]): void;
  back(): void;
}) {
  const [response, edit] = useState("");
  const [error, warn] = useState("");
  const [preview, review] = useState<Stop[]>();
  const parse = () => {
    try {
      review(parseGuide(response, reference, files));
    } catch (cause) {
      warn(
        cause instanceof SyntaxError
          ? "Paste the complete guide as JSON."
          : cause instanceof Error
            ? cause.message
            : "Invalid guide.",
      );
    }
  };
  return (
    <>
      <DialogBody className="grid min-w-0 content-start gap-3 p-4">
        <Text size="control" wrap>
          Paste a private guide for #{reference.number} at{" "}
          {reference.headSha.slice(0, 10)}. Review it before using it in this
          tab. Code excerpts come only from the open diff.
        </Text>
        <Textarea
          aria-label="Guide JSON"
          spellCheck={false}
          autoComplete="off"
          maxLength={65536}
          rows={8}
          value={response}
          onChange={(event) => {
            edit(event.target.value);
            review(undefined);
            warn("");
          }}
        />
        {error && (
          <Text role="alert" tone="danger" size="control" wrap>
            {error}
          </Text>
        )}
        {preview && (
          <>
            <Text size="control" weight="medium">
              Preview {preview.length} {preview.length === 1 ? "stop" : "stops"}
            </Text>
            {preview.map((stop, i) => (
              <div key={i} className="grid gap-1 border-t pt-2">
                <Text size="control" wrap>
                  {i + 1}. {stop.title}
                </Text>
                <Text size="meta" tone="muted" wrap>
                  {stopFilePaths(stop).slice(0, 6).join(", ")}
                </Text>
                {stop.summary && (
                  <Text size="control" wrap>
                    {stop.summary}
                  </Text>
                )}
              </div>
            ))}
          </>
        )}
      </DialogBody>
      <DialogFooter>
        <Button variant="quiet" onClick={back}>
          Cancel
        </Button>
        {preview ? (
          <Button variant="primary" onClick={() => apply(preview)}>
            Use guide
          </Button>
        ) : (
          <Button variant="primary" disabled={!response.trim()} onClick={parse}>
            Preview guide
          </Button>
        )}
      </DialogFooter>
    </>
  );
}

function GuideTour({
  files,
  select,
  guide,
  open,
  close,
}: Props & { open: boolean; close(): void }) {
  const byPath = useMemo(
    () => new Map(files.map((file) => [file.path, file])),
    [files],
  );
  const [agent, setAgent] = useState<Stop[]>();
  const [useAgent, toggleAgent] = useState(false);
  const stops = useMemo(
    () => (useAgent && agent ? agent : fileTour(files)),
    [files, agent, useAgent],
  );
  const [importing, setImporting] = useState(false);
  const [railOpen, showRail] = useState(false);
  const [position, move] = useState(0);
  const [seen, visit] = useState(() => new Set<number>());
  const [first, page] = useState(0);
  const scroll = useRef<HTMLDivElement>(null);
  const transferred = useRef(false);
  const stop = stops[position];
  if (!stop || !open) return null;
  const change = (next: number) => {
    if (next > position) visit((current) => new Set(current).add(position));
    move(next);
    page(Math.floor(next / 50) * 50);
    showRail(false);
    if (scroll.current) scroll.current.scrollTop = 0;
  };
  const step = (delta: 1 | -1) =>
    change(stepTourPosition(position, delta, stops.length));
  const reset = (custom: boolean) => {
    toggleAgent(custom);
    change(0);
    visit(new Set());
  };
  const dismiss = () => {
    setImporting(false);
    showRail(false);
    close();
  };
  const next = position + 1 < stops.length;
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) dismiss();
      }}
    >
      <DialogContent
        size="media"
        layout="scroll"
        data-private-editor=""
        aria-keyshortcuts="J K"
        onOpenAutoFocus={() => {
          transferred.current = false;
        }}
        onCloseAutoFocus={(event) => {
          if (transferred.current) event.preventDefault();
        }}
        onKeyDown={(event) => {
          if (
            importing ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229 ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.shiftKey
          )
            return;
          if (
            !(event.target instanceof Element) ||
            !event.currentTarget.contains(event.target) ||
            event.target.closest(
              'textarea,input,select,[contenteditable="true"],[role="menu"],[role="combobox"]',
            )
          )
            return;
          const key = event.key.toLowerCase();
          if (key !== "j" && key !== "k") return;
          event.preventDefault();
          event.stopPropagation();
          step(key === "j" ? 1 : -1);
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {importing
              ? "Use agent guide"
              : useAgent
                ? "Agent review guide"
                : "Guided diff tour"}
          </DialogTitle>
        </DialogHeader>
        {importing && guide?.reference ? (
          <ImportGuide
            reference={guide.reference}
            files={files}
            back={() => setImporting(false)}
            apply={(stops) => {
              setAgent(stops);
              reset(true);
              setImporting(false);
            }}
          />
        ) : (
          <>
            <DialogBody className="@container/tour flex min-h-0 flex-col">
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
                <Button
                  variant="quiet"
                  aria-expanded={railOpen}
                  className="@3xl/tour:hidden"
                  onClick={() => showRail(!railOpen)}
                >
                  Stops <ChevronDown />
                </Button>
                <Text
                  size="meta"
                  tone="muted"
                  role="status"
                  className="tabular-nums"
                >
                  Stop {position + 1} of {stops.length}
                </Text>
                <IconButton
                  label="Previous stop"
                  disabled={!position}
                  onClick={() => step(-1)}
                >
                  <ChevronUp />
                </IconButton>
                <IconButton
                  label="Next stop"
                  disabled={!next}
                  onClick={() => step(1)}
                >
                  <ChevronDown />
                </IconButton>
                <Text
                  size="meta"
                  tone="muted"
                  className="hidden @xl/tour:inline"
                >
                  J / K
                </Text>
                {guide?.reference && (
                  <Button
                    variant="quiet"
                    className="ml-auto"
                    onClick={() => setImporting(true)}
                  >
                    Use agent guide
                  </Button>
                )}
              </div>
              <div className="flex min-h-0 flex-1">
                <aside
                  aria-label="Review stops"
                  className={`min-h-0 shrink-0 overflow-y-auto border-r p-2 @3xl/tour:block @3xl/tour:w-56 ${railOpen ? "w-full" : "hidden"}`}
                >
                  {first > 0 && (
                    <Button variant="quiet" onClick={() => page(first - 50)}>
                      Earlier stops
                    </Button>
                  )}
                  {stops.slice(first, first + 50).map((item, i) => {
                    const index = first + i;
                    const count = stopFilePaths(item).length;
                    return (
                      <ListRow
                        key={index}
                        label={item.title}
                        selected={index === position}
                        description={
                          count === 1
                            ? stopFilePaths(item)[0]
                            : count
                              ? `${count} files`
                              : "Context"
                        }
                        leading={
                          seen.has(index) ? (
                            Check
                          ) : (
                            <Text size="meta" tone="muted">
                              {index + 1}
                            </Text>
                          )
                        }
                        onOpen={() => change(index)}
                      />
                    );
                  })}
                  {first + 50 < stops.length && (
                    <Button variant="quiet" onClick={() => page(first + 50)}>
                      Later stops
                    </Button>
                  )}
                </aside>
                <div
                  ref={scroll}
                  className={`min-h-0 min-w-0 flex-1 overflow-y-auto p-4 @3xl/tour:block ${railOpen ? "hidden" : ""}`}
                >
                  <GuideStop
                    key={position}
                    stop={stop}
                    files={byPath}
                    open={(path) => {
                      transferred.current = true;
                      dismiss();
                      select(path);
                    }}
                    ask={
                      guide?.ask &&
                      ((question) => {
                        transferred.current = true;
                        dismiss();
                        guide.ask?.(question);
                      })
                    }
                  />
                </div>
              </div>
            </DialogBody>
            <DialogFooter>
              {agent && (
                <Button variant="quiet" onClick={() => reset(!useAgent)}>
                  {useAgent ? "File order" : "Agent order"}
                </Button>
              )}
              <Button variant="quiet" onClick={dismiss}>
                Back to diff
              </Button>
              {next ? (
                <Button variant="primary" onClick={() => step(1)}>
                  Continue
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    visit((previous) => new Set(previous).add(position));
                    dismiss();
                  }}
                >
                  Finish tour
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Retain in-memory progress across file jumps only while the owning review
// remains mounted. Never carry a pasted answer into a changed working tree.
export function useReviewTour(
  files: Props["files"],
  select: Props["select"],
  guide?: ReviewGuideOptions,
) {
  const [active, set] = useState<{ files: Props["files"]; open: boolean }>();
  const valid =
    !guide?.disabled &&
    !!files.length &&
    files.length <= 4000 &&
    new Set(files.map((f) => f.path)).size === files.length;
  const open = () => {
    if (valid) set({ files, open: true });
  };
  const matches =
    active &&
    (active.files === files ||
      (active.files.length === files.length &&
        active.files.every(
          (f, i) =>
            f.path === files[i]!.path &&
            f.patch === files[i]!.patch &&
            f.previousPath === files[i]!.previousPath,
        )));
  const started = useRef(false);
  useEffect(() => {
    if (!guide?.requested) started.current = false;
    if (guide?.requested && valid && !started.current) {
      started.current = true;
      set({ files, open: true });
      guide.consume?.();
    } else if (active && !matches) set(undefined);
  }, [active, guide, valid, files, matches]);
  return {
    valid,
    open,
    dialog: matches && valid && (
      <GuideTour
        key={JSON.stringify(guide?.reference)}
        files={files}
        select={select}
        guide={guide}
        open={active.open}
        close={() => set({ files, open: false })}
      />
    ),
  };
}
