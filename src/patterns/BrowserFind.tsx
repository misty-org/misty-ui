// Ported from Orca browser-pane/assemble-chrome/find/BrowserFind.tsx and
// lib/text-search/find-query-bounds. MIT, Copyright (c) 2026 Lovecast Inc.
// The native child sits above the web app. Reserve a row instead of covering it.
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { SearchField } from "../controls/SearchField";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";

export type BrowserFindOperation = "start" | "next" | "previous" | "stop";
export interface BrowserFindProps {
  focusRequest: number;
  onFind(
    operation: BrowserFindOperation,
    query: string,
  ): Promise<boolean | null>;
  onClose(): void;
}

const maxQueryBytes = 2 * 1024;
const valid = (value: string) =>
  value.length <= maxQueryBytes &&
  !value.includes("\0") &&
  new TextEncoder().encode(value).length <= maxQueryBytes;

/** Mounted only while the same owner and tab are selected and unlocked. */
export function BrowserFind({
  focusRequest,
  onFind,
  onClose,
}: BrowserFindProps) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [result, setResult] = useState<{ query: string; message: string }>();
  const request = useRef(0);
  const active = useRef("");
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const acceptable = valid(query);
  const ready = !!query && acceptable && !composing;

  useLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, [focusRequest]);
  useLayoutEffect(
    () => () => {
      ++request.current;
      clearTimeout(pending.current);
      if (active.current) void onFind("stop", "").catch(() => undefined);
      active.current = "";
    },
    [onFind],
  );

  const run = (operation: BrowserFindOperation) => {
    clearTimeout(pending.current);
    const id = ++request.current;
    const search = operation === "stop" ? "" : query;
    if (!search && !active.current) return;
    active.current = search;
    void onFind(operation, search).then(
      (found) => {
        if (id !== request.current || !search) return;
        setResult({
          query: search,
          message: found === false ? "No matches" : found ? "Match found" : "",
        });
      },
      () => {
        if (id !== request.current || !search) return;
        active.current = "";
        setResult({ query: search, message: "Find unavailable" });
      },
    );
  };

  useLayoutEffect(() => {
    ++request.current;
    setResult(undefined);
    if (composing) return;
    if (!ready) run("stop");
    else pending.current = setTimeout(() => run("start"), 130);
    return () => clearTimeout(pending.current);
  }, [composing, ready, query, onFind]);

  function step(previous: boolean) {
    if (!ready) return;
    run(active.current === query ? (previous ? "previous" : "next") : "start");
  }

  const key = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || composing) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") onClose();
    else step(event.shiftKey);
  };
  const message = !acceptable
    ? "Query too long"
    : result?.query === query
      ? result.message
      : "";

  return (
    <div
      className="flex min-w-0 flex-none items-center gap-1 border-b px-2 py-1"
      onKeyDown={(event) => {
        event.stopPropagation();
        if (
          event.key === "Escape" &&
          !event.nativeEvent.isComposing &&
          !composing
        ) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <SearchField
        ref={input}
        aria-label="Find in page"
        placeholder="Find in page"
        autoCapitalize="off"
        autoCorrect="off"
        containerClassName="flex-1"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onClear={() => setQuery("")}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={key}
      />
      {message && (
        <Text role="status" tone="muted" size="caption" wrap>
          {message}
        </Text>
      )}
      <IconButton
        label="Previous match"
        size="sm"
        disabled={!ready}
        onClick={() => step(true)}
      >
        <ChevronUp />
      </IconButton>
      <IconButton
        label="Next match"
        size="sm"
        disabled={!ready}
        onClick={() => step(false)}
      >
        <ChevronDown />
      </IconButton>
      <IconButton label="Close find in page" size="sm" onClick={onClose}>
        <X />
      </IconButton>
    </div>
  );
}
