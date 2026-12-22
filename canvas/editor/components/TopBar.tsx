// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { lazy, Suspense, useEffect, useRef, useState } from "react";

const LONG_PRESS_MS = 450;
import { nameWithDetail } from "../../ui/index";
import { peopleRef } from "../lib/people";
import { Ic } from "../icons";
import type { Peer } from "../lib/presence";
import type { Meta } from "../lib/meta";
import { useShell, type Anchor } from "./overlay";
import { readableOn } from "../lib/color";
import { isMac } from "../lib/keys";
import type { ExportFormat } from "../host";

// WEB-08 budget: the menus load when one opens.
const TopMenus = lazy(() => import("./TopMenus"));

/** VH-01d frame 1a: the shortcut shown next to "Version history". */
export const HISTORY_KEY = isMac ? "⌥⌘H" : "Ctrl+Alt+H";

export interface TopBarProps {
  meta: Meta;
  parent: string;
  hostName: string;
  /** Edited since the app last saved; absent when the app does not say. */
  unsaved?: boolean;
  peers: Peer[];
  following: string | null;
  openThreads: number;
  commentsOpen: boolean;
  wide: boolean;
  /** Click toggles following; a long press (touch) always starts it. */
  onFollow(p: Peer, start?: boolean): void;
  onComments(): void;
  onWide(): void;
  /** FC-10: "Import…" (only when the app lets this person import). */
  onImportInto?: () => void;
  /** Absent when the app has no export. */
  onExport?(fmt: ExportFormat): void;
  /** VH-01d frame 1a: "Version history ⌥⌘H". */
  onHistory(): void;
  /** "Name this version": edit access. */
  onNameVersion?: () => void;
  onShortcuts(): void;
  /** SRCH-01: "Find in canvas ⌘F". */
  onFind?: () => void;
  /** SRCH-04: "Search all canvases ⌘⇧F". */
  onSearchAll(): void;
  /** LINK-04 (2b, 4a): "Linked from" in the side panel (a sheet on phones). */
  onLinkedFrom(): void;
  /** GRAPH-02 (1b): the local graph in the side panel. */
  onGraph(): void;
  graphOpen: boolean;
}

export function TopBar(props: TopBarProps) {
  const { compact } = useShell();
  // Fetched right after first paint, so a menu opens at once.
  useEffect(() => {
    const t = window.setTimeout(() => void import("./TopMenus").catch(() => undefined), 0);
    return () => window.clearTimeout(t);
  }, []);
  const pressed = useRef<{ id: number; fired: boolean } | null>(null);
  const [pop, setPop] = useState<{ kind: "status" | "more" | "people"; anchor: Anchor } | null>(null);
  const open = (kind: "status" | "more" | "people") => (e: React.MouseEvent) =>
    setPop(pop?.kind === kind ? null : { kind, anchor: e.currentTarget as HTMLElement });
  const close = () => setPop(null);
  const { meta } = props;
  const visible = compact ? props.peers.slice(0, 2) : props.peers.slice(0, 6);
  const extra = props.peers.length - visible.length;
  // docs/21: shared names carry their second line; initials get a subscript on collision.
  const people = peopleRef.current;
  const dupes = people?.dupes() ?? new Set<string>();
  const shown = (p: Peer) => nameWithDetail(p, dupes);

  return (
    <div className="top">
      <div className="crumbs">
        {props.parent ? (
          <>
            <span className="cparent">{props.parent}</span>
            <span className="sep">/</span>
          </>
        ) : null}
        <span className={`ctile tone-${meta.tone}`}>
          <Ic name={meta.icon} size={14} />
        </span>
        <span className="cname">{meta.title || "Untitled"}</span>
      </div>
      {props.unsaved === undefined ? null : <StatusButton unsaved={props.unsaved} hostName={props.hostName} onClick={open("status")} />}
      <div className="avs" aria-label="People here">
        {visible.map((p) => (
          <button
            key={p.id}
            className={"av" + (props.following === p.id ? " following" : "")}
            style={{ background: p.color, color: readableOn(p.color) }}
            title={p.me ? `${shown(p)} (you)` : p.role === "view" ? `${shown(p)} · viewing` : props.following === p.id ? `Following ${shown(p)} · click to stop` : `${shown(p)} · click or hold to follow`}
            aria-label={peerLabel({ ...p, name: shown(p) }, props.following === p.id)}
            aria-pressed={p.me ? undefined : props.following === p.id}
            onClick={() => {
              if (p.me) return;
              // The click that ends a long press must not stop what the press started.
              if (pressed.current?.fired) return void (pressed.current = null);
              props.onFollow(p);
            }}
            onPointerDown={(e) => {
              if (p.me || e.button !== 0) return;
              const id = window.setTimeout(() => {
                if (!pressed.current) return;
                pressed.current.fired = true;
                navigator.vibrate?.(10);
                props.onFollow(p, true);
              }, LONG_PRESS_MS);
              pressed.current = { id, fired: false };
            }}
            onPointerUp={() => pressed.current && !pressed.current.fired && (window.clearTimeout(pressed.current.id), (pressed.current = null))}
            onPointerLeave={() => pressed.current && !pressed.current.fired && (window.clearTimeout(pressed.current.id), (pressed.current = null))}
            onPointerCancel={() => pressed.current && (window.clearTimeout(pressed.current.id), (pressed.current = null))}
            onContextMenu={(e) => !p.me && e.preventDefault()}
          >
            {p.avatar ? (
              <img src={p.avatar} alt="" />
            ) : (
              <span aria-hidden="true">{people?.initialsOf(p.id, p.name) ?? initials(p.name)}</span>
            )}
            {p.typing && !p.me ? <span className="dot" /> : null}
            {p.role === "view" ? (
              <span className="eye">
                <Ic name="eye" size={9} />
              </span>
            ) : null}
          </button>
        ))}
        {extra > 0 ? (
          <button className="av more" onClick={open("people")} aria-label={`${extra} more people here`} title="Everyone here">
            <span aria-hidden="true">+{extra}</span>
          </button>
        ) : null}
      </div>
      <button
        className="ib rel"
        onClick={props.onComments}
        title="Comments"
        aria-label={props.openThreads ? `Comments, ${props.openThreads} open` : "Comments"}
        aria-pressed={props.commentsOpen}
      >
        <Ic name="message-square" />
        {props.openThreads ? (
          <span className="badge" aria-hidden="true">
            {props.openThreads}
          </span>
        ) : null}
      </button>
      <button className="ib" onClick={props.onGraph} title="Graph" aria-label="Graph" aria-pressed={props.graphOpen}>
        <Ic name="graph" />
      </button>
      <button className="ib" onClick={open("more")} title="More" aria-label="More options">
        <Ic name="ellipsis" />
      </button>

      {pop ? (
        <Suspense fallback={null}>
          <TopMenus kind={pop.kind} anchor={pop.anchor} close={close} bar={props} shown={shown} />
        </Suspense>
      ) : null}
    </div>
  );
}

/** Accessible name for an avatar: who, what they are doing, and what a click does. */
export function peerLabel(p: Peer, following: boolean): string {
  if (p.me) return `${p.name} (you)`;
  return following ? `Stop following ${p.name}` : `Follow ${p.name}`;
}

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

function StatusButton({ unsaved, hostName, onClick }: { unsaved: boolean; hostName: string; onClick(e: React.MouseEvent): void }) {
  const label = unsaved ? "Unsaved changes" : "Saved";
  const title = unsaved ? label : `${label} to ${hostName}`;
  return (
    <button className={"status " + (unsaved ? "" : "ok")} onClick={onClick} title={title} aria-label={title} aria-haspopup="dialog">
      <Ic name={unsaved ? "clock" : "circle-check"} size={16} />
      <span className="lbl" aria-hidden="true">
        {label}
      </span>
    </button>
  );
}
