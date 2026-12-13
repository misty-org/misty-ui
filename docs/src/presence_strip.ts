// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Who is in this shared document: the avatar strip at the right of the header,
// immediately before Share (`docs/174` RC-07, `docs/109` HF-330).
//
// Google Docs, Word on the web and ONLYOFFICE all put the people in a document
// in the same place — a row of round, coloured chips at the right end of the
// header, just before Share — and all three make a chip a way to find that
// person: Docs and Word scroll to their cursor, ONLYOFFICE lists them from a
// users button with a count. This is that row.
//
// ONE seam for what a participant looks like: `participantDisplay`, with the
// input and output `docs/175` §14 fixes. Today the room carries no profile at
// all — a participant is the number the relay assigned (`docs/169` §Presence) —
// so a chip says "P2", and its tooltip and accessible name say, in words, that
// the number stands in for a name this host does not share. When profiles
// arrive (their transport is `docs/175`'s, not this file's), they reach the
// chrome as `participant.profile` with `attested`, and nothing below the seam
// changes. The owner's rules for them (`docs/175` §12) are already here:
//
//   * a CLAIMED name (`attested` false) is shown, marked unverified in its style,
//     tooltip and accessible name, and never with an avatar image;
//   * two people with one display name are told apart by a display-only suffix,
//     "Name (2)" (`displayRoster`), in chips, tooltips and accessible names;
//   * an avatar is drawn only from a non-null `avatarUrl`, through
//     `<img referrerpolicy="no-referrer">`, and falls back to initials on error.
//
// The remote caret label (`collab_presence.mjs`) reads the same seam, so a caret
// and its chip cannot disagree on a name or a colour.
//
// Complexity: everything here is O(participants), which the engine caps at
// `maxParticipants()`; nothing reads the document.
import { editorSignal } from "./dom_root";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import { list as listFormat } from "./i18n";

export type PresenceTranslate = (key: string, params?: Record<string, unknown>) => string;

/** A relay participant number, or nothing before the room has welcomed this tab. */
export type ClientId = number | null | undefined;

export interface ParticipantProfile {
  id?: unknown;
  name?: unknown;
  initials?: unknown;
  color?: unknown;
  avatarUrl?: unknown;
}

export interface ParticipantInput {
  client?: ClientId;
  profile?: ParticipantProfile | null;
  attested?: boolean;
  isSelf?: boolean;
}

/** A roster entry: a bare participant number today, or a seam input once profiles exist. */
export type RosterEntry = ClientId | ParticipantInput;

export interface ParticipantView {
  key: string;
  client: number | null;
  isSelf: boolean;
  numbered: boolean;
  label: string;
  initials: string;
  verified: boolean;
  color: string;
  ink: string;
  avatarUrl: string | null;
}

export interface ParticipantDisplayOptions {
  t: PresenceTranslate;
  avatars?: string;
}

export type ParticipantDisplay = (participant: ParticipantInput | null | undefined, options: ParticipantDisplayOptions) => ParticipantView;

type TimerId = ReturnType<typeof setTimeout>;

/** Chips drawn before the rest fold into "+N" (Docs shows a handful, then a count). */
export const STRIP_CHIPS = 4;
/** Arrivals settle for this long after joining before any are announced, so the
 *  people already in the room are not read out as if they had just walked in. */
export const SETTLE_MS = 1500;
/** At most one join/leave announcement per window; changes inside it are batched. */
export const ANNOUNCE_MS = 2000;

/** The hue for relay participant `client`: the golden-angle palette the remote
 *  caret has always used, so a chip and a caret are the same colour. */
function hue(client: ClientId): number {
  return (Number(client) * 137.508) % 360;
}

/** `[r, g, b]` in 0..1 for `hsl(h 70% 38%)`, the palette's fixed saturation and lightness. */
function rgbOf(h: number, s = 0.7, l = 0.38): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function luminance([r, g, b]: readonly number[]): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** The WCAG contrast ratio between two relative luminances. */
export function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Black or white, whichever reads better on a background of luminance `l`.
 *  For any background one of the two clears 4.5:1. */
function inkFor(l: number): string {
  return contrast(l, 1) >= contrast(l, 0) ? "#ffffff" : "#000000";
}

/** The participant's palette colour and the text colour that reads on it.
 *  White alone does not: on the palette's yellows it measures about 2.6:1. */
export function participantColor(client: ClientId): { color: string; ink: string; luminance: number } {
  const rgb = rgbOf(hue(client));
  const background = luminance(rgb);
  return { color: `hsl(${hue(client)} 70% 38%)`, ink: inkFor(background), luminance: background };
}

/** A host's `#rrggbb` colour with its ink, or null for anything else (a colour
 *  this file cannot measure is not used, so its ink cannot be wrong). */
function hostColor(value: unknown): { color: string; ink: string } | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(value ?? ""));
  if (!m) return null;
  const rgb = m.slice(1).map((h) => parseInt(h, 16) / 255);
  return { color: `#${m.slice(1).join("")}`.toLowerCase(), ink: inkFor(luminance(rgb)) };
}

/** Whether an avatar may be drawn under the mount's policy (`docs/175` §8.1): a
 *  fetched image tells its server who looked and when, so only with consent; a
 *  `data:` URL of at most 1,024 characters fetches nothing and needs none. */
function avatarAllowed(url: unknown, avatars: string): boolean {
  const value = String(url ?? "");
  if (!value) return false;
  return avatars === "fetch" || (value.startsWith("data:") && value.length <= 1024);
}

/** Initials from a display name: the first letter of its first and last words. */
function initialsOf(name: string): string {
  const words = String(name).trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return "?";
  const first = [...words[0]][0] ?? "";
  const last = words.length > 1 ? [...words[words.length - 1]][0] ?? "" : "";
  return (first + last).toLocaleUpperCase();
}

/** What one participant looks like in the chrome. THE seam (see the file comment).
 *
 *  Input (`docs/175` §14): `{ client, profile?, attested, isSelf }`. `client` is
 *  the relay's participant number (0-based, or null before the room has welcomed
 *  this tab); `profile` is `{ id, name, initials?, color?, avatarUrl? }` when a
 *  host supplies one; `attested` says the host vouches for it.
 *
 *  Output: `{ label, initials, color, avatarUrl, verified, isSelf }`, plus what
 *  the chrome needs to draw and address it: `key`, `client`, `ink`, and
 *  `numbered` (no profile: the label is the relay's number, and the chrome says
 *  so). `avatarUrl` is null unless the profile is attested — a claimed identity
 *  never shows a picture, because a picture is the easiest thing to borrow — AND
 *  the mount consented to fetching (`avatars: "fetch"`, `docs/175` §8.1), or the
 *  picture is a small `data:` URL that fetches nothing. `avatars` comes from the
 *  mount configuration the caller was built with, never from a global. */
export function participantDisplay(participant: ParticipantInput | null | undefined, { t, avatars = "never" }: ParticipantDisplayOptions): ParticipantView {
  const client = participant?.client;
  const hasNumber = Number.isSafeInteger(client) && (client as number) >= 0;
  const profile = participant?.profile && String(participant.profile.name ?? "").trim() ? participant.profile : null;
  const verified = Boolean(profile && participant?.attested);
  const palette = participantColor(hasNumber ? client : 0);
  // A claimed colour could be anyone's; only a vouched-for one replaces the palette.
  const chosen = (verified && profile && hostColor(profile.color)) || palette;
  const label = profile ? String(profile.name).trim()
    : hasNumber ? t("collab.participant", { number: (client as number) + 1 }) : "";
  const initials = profile
    ? String(profile.initials ?? "").trim() || initialsOf(label)
    : hasNumber ? t("collab.presence.initials", { number: (client as number) + 1 }) : "";
  return Object.freeze({
    key: hasNumber ? String(client) : "self",
    client: hasNumber ? (client as number) : null,
    isSelf: Boolean(participant?.isSelf),
    numbered: !profile,
    label, initials, verified,
    color: chosen.color, ink: chosen.ink,
    avatarUrl: verified && profile && avatarAllowed(profile.avatarUrl, avatars) ? String(profile.avatarUrl) : null,
  });
}

/** Every participant's view, with duplicate labels told apart: the second and
 *  later holders of one label, in participant-number order, read "Name (2)",
 *  "Name (3)". Display only — nothing is renamed. O(participants). */
export interface DisplayRosterOptions {
  t: PresenceTranslate;
  display?: ParticipantDisplay;
  avatars?: string;
}

export function displayRoster(participants: readonly ParticipantInput[], { t, display = participantDisplay, avatars = "never" }: DisplayRosterOptions): ParticipantView[] {
  const views = participants.map((p) => display(p, { t, avatars }));
  const seen = new Map<string, number>();
  const order = views.map((v, i) => i).sort((a, b) => (views[a].client ?? -1) - (views[b].client ?? -1));
  const out = [...views];
  for (const i of order) {
    const view = views[i];
    if (view.numbered || !view.label) continue;
    const key = view.label.toLocaleLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count > 1) out[i] = Object.freeze({ ...view, label: t("collab.presence.duplicate", { name: view.label, count }) });
  }
  return out;
}

/** The accessible name, which is also the tooltip, for one chip. It says where a
 *  number stands in for a name, or where a name is only claimed, and what
 *  pressing the chip does. */
export function chipLabel(view: ParticipantView, t: PresenceTranslate): string {
  const who = !view.label ? ""
    : view.numbered ? t("collab.presence.unnamed", { name: view.label })
      : view.verified ? view.label : t("collab.presence.unverified", { name: view.label });
  if (view.isSelf) return who ? t("collab.presence.you", { name: who }) : t("collab.presence.youAlone");
  return t("collab.presence.goTo", { name: who });
}

/** Normalises one roster entry: a bare participant number today, or an object
 *  carrying `profile`/`attested` once a host supplies them. */
function entry(value: RosterEntry): ParticipantInput {
  return typeof value === "object" && value !== null ? value : { client: value };
}

/** Self first, then everyone else in participant-number order (the engine's
 *  order, so two replicas draw the room alike); the first `max` are chips and the
 *  rest are the "+N". Entries are seam inputs (`participantDisplay`). */
export interface StripRoster {
  self: RosterEntry;
  others: readonly RosterEntry[];
}

export interface StripPlan {
  people: ParticipantInput[];
  chips: ParticipantInput[];
  overflow: ParticipantInput[];
}

export function planStrip({ self, others }: StripRoster, max = STRIP_CHIPS): StripPlan {
  const mine = entry(self);
  const seen = new Set([mine.client]);
  const rest = others.map(entry).filter((p) => !seen.has(p.client) && seen.add(p.client))
    .sort((a, b) => Number(a.client) - Number(b.client));
  const people = [{ ...mine, isSelf: true }, ...rest.map((p) => ({ ...p, isSelf: false }))];
  return { people, chips: people.slice(0, max), overflow: people.slice(max) };
}

/** Joins and leaves, said once per window rather than once per frame.
 *
 *  The baseline is the set of OTHER participants. `update` diffs against it;
 *  a join and a leave of one participant inside a window cancel out. `open`
 *  (and a reconnect) start a settle period in which the baseline is taken
 *  silently — everyone already there is not news. */
export interface JoinAnnouncerDeps {
  announce: (said: Array<[string, string]>) => void;
  name: (client: ClientId) => string;
  setTimer?: (handler: () => void, ms: number) => TimerId;
  clearTimer?: (id: TimerId) => void;
  settleMs?: number;
  windowMs?: number;
  join?: (items: string[]) => string;
}

export interface JoinAnnouncer {
  open(): void;
  close(): void;
  update(others: Iterable<ClientId>): void;
}

export function createJoinAnnouncer({ announce, name, setTimer = setTimeout, clearTimer = clearTimeout,
  settleMs = SETTLE_MS, windowMs = ANNOUNCE_MS, join = (items) => listFormat(items) }: JoinAnnouncerDeps): JoinAnnouncer {
  let baseline = new Set<ClientId>();
  let settling = false;
  let settleTimer: TimerId | null = null;
  let flushTimer: TimerId | null = null;
  const pending = new Map<ClientId, "joined" | "left">();
  function cancel() {
    if (settleTimer !== null) clearTimer(settleTimer);
    if (flushTimer !== null) clearTimer(flushTimer);
    settleTimer = flushTimer = null;
    pending.clear();
  }
  function flush() {
    flushTimer = null;
    const joined: string[] = [], left: string[] = [];
    for (const [client, change] of [...pending].sort((a, b) => Number(a[0]) - Number(b[0]))) (change === "joined" ? joined : left).push(name(client));
    pending.clear();
    const said = [joined.length ? ["joined", join(joined)] as [string, string] : null, left.length ? ["left", join(left)] as [string, string] : null].filter((item): item is [string, string] => Boolean(item));
    if (said.length) announce(said);
  }
  return {
    /** Starts (or restarts, on reconnect) a quiet settle period with an empty room. */
    open() {
      cancel();
      baseline = new Set();
      settling = true;
      settleTimer = setTimer(() => { settleTimer = null; settling = false; }, settleMs);
    },
    close() { cancel(); baseline = new Set(); settling = false; },
    update(others) {
      const next = new Set(others);
      if (!settling) {
        for (const client of next) if (!baseline.has(client)) {
          if (pending.get(client) === "left") pending.delete(client); else pending.set(client, "joined");
        }
        for (const client of baseline) if (!next.has(client)) {
          if (pending.get(client) === "joined") pending.delete(client); else pending.set(client, "left");
        }
        if (pending.size && flushTimer === null) flushTimer = setTimer(flush, windowMs);
      }
      baseline = next;
    },
  };
}


/** One chip as the strip draws it: who, how they are marked, and the name its
 *  tooltip and accessible name carry. */
export interface PresenceChipView {
  key: string;
  isSelf: boolean;
  verified: boolean;
  unverified: boolean;
  color: string;
  ink: string;
  label: string;
  initials: string;
  avatarUrl: string | null;
}

/** What the presence strip renders (`ui/PresenceStrip.tsx`). */
export const presenceStripSlice = defineSlice("presenceStrip", () => ({
  shown: false,
  label: null as string | null,
  chips: [] as readonly PresenceChipView[],
  moreHidden: false,
  moreText: "",
  moreTitle: null as string | null,
  peopleCount: "",
  peopleTitle: null as string | null,
  heading: "",
  open: false,
  expanded: null as "more" | "people" | null,
  rows: [] as readonly PresenceChipView[],
  live: "",
  revision: 0,
}));

/** The strip's handlers, for the component that renders it. */
export const presenceStripHandlers = defineLocal("presenceStrip", () => ({
  press: (_key: string): void => {},
  pressRow: (_key: string): void => {},
  toggle: (_trigger: "more" | "people", _from: HTMLButtonElement): void => {},
  keydown: (_event: KeyboardEvent): void => {},
}));

/** The strip itself. `goTo(client)` scrolls to that participant's caret and
 *  returns false when there is none to scroll to. */
export interface PresenceStripDeps {
  root: Document;
  t: PresenceTranslate;
  goTo: (client: number) => boolean;
  status?: (text: string, kind: string) => void;
  display?: ParticipantDisplay;
  avatars?: string;
  setTimer?: (handler: () => void, ms: number) => TimerId;
  clearTimer?: (id: TimerId) => void;
}

export interface PresenceStripUpdate {
  self?: RosterEntry;
  others?: readonly RosterEntry[];
  reconnected?: boolean;
}

export interface PresenceStrip {
  readonly element: HTMLDivElement | null;
  show(inRoom: boolean): void;
  update(roster: PresenceStripUpdate): void;
  reflect(): void;
}

export function createPresenceStrip({ root, t, goTo, status,
  display = participantDisplay, avatars = "never", setTimer = setTimeout, clearTimer = clearTimeout }: PresenceStripDeps): PresenceStrip {
  const scope: DocsScope = currentScope();
  const set = (patch: Partial<ReturnType<typeof presenceStripSlice.get>>) => presenceStripSlice.set(scope, patch);
  const get = () => presenceStripSlice.get(scope);

  let state: { self: RosterEntry; others: RosterEntry[] } = { self: null, others: [] };
  /** The views last drawn, by participant key, so a press acts on what it showed. */
  let current = new Map<string, ParticipantView>();
  /** The last label each participant was drawn with, so a departure is announced
   *  by the name the reader saw, after the roster has dropped it. */
  const lastLabel = new Map<ClientId, string>();
  let shown = false;
  let opener: HTMLButtonElement | null = null;

  function chipView(view: ParticipantView): PresenceChipView {
    return {
      key: view.key,
      isSelf: view.isSelf,
      verified: view.verified,
      // Claimed, not vouched for: drawn so it reads as a claim (`docs/175` §12).
      unverified: !view.numbered && !view.verified,
      color: view.color,
      ink: view.ink,
      label: chipLabel(view, t),
      initials: view.initials,
      avatarUrl: view.avatarUrl,
    };
  }
  /** Scrolls to a participant's caret, or says why it cannot. */
  function jump(view: ParticipantView): void {
    if (view.isSelf || view.client === null) return;
    if (!goTo(view.client)) status?.(t("collab.presence.noCaret", { name: view.label }), "warn");
  }

  function render(): void {
    if (!shown) return;
    const plan = planStrip(state);
    const everyone = displayRoster(plan.people, { t, display, avatars });
    current = new Map(everyone.map((view) => [view.key, view]));
    for (const view of everyone) if (view.client !== null) lastLabel.set(view.client, view.label);
    const chipViews = everyone.slice(0, plan.chips.length);
    const total = plan.people.length;
    const everyoneTitle = t("collab.presence.everyone", { count: total });
    set({
      chips: chipViews.map(chipView),
      label: t("collab.presence.label"),
      moreHidden: plan.overflow.length === 0,
      moreText: t("collab.presence.more", { count: plan.overflow.length }),
      moreTitle: t("collab.presence.moreLabel", { count: plan.overflow.length }),
      peopleCount: String(total),
      peopleTitle: everyoneTitle,
      heading: everyoneTitle,
      revision: get().revision + 1,
      ...(get().open ? { rows: everyone.map(chipView) } : {}),
    });
  }
  function rowButtons(): HTMLButtonElement[] {
    return [...(elementOf(scope, "presenceListRows")?.querySelectorAll("button") ?? [])];
  }
  function open(trigger: "more" | "people", from: HTMLButtonElement): void {
    opener = from;
    commit(() => {
      set({ open: true, expanded: trigger });
      render();
    });
    (rowButtons()[0] ?? from).focus();
  }
  function close({ restore = true }: { restore?: boolean } = {}): void {
    if (!get().open) return;
    set({ open: false, expanded: null });
    if (restore) opener?.focus();
    opener = null;
  }

  const handlers = presenceStripHandlers(scope);
  handlers.press = (key) => {
    const view = current.get(key);
    if (view) jump(view);
  };
  handlers.pressRow = (key) => {
    const view = current.get(key);
    close();
    if (view) jump(view);
  };
  handlers.toggle = (trigger, from) => (get().open ? close() : open(trigger, from));
  handlers.keydown = (event) => {
    const items = rowButtons();
    const at = items.indexOf(root.activeElement as HTMLButtonElement);
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length) items[(at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    } else if (event.key === "Tab") close({ restore: false });
  };
  root.addEventListener("pointerdown", (event) => {
    if (get().open && !elementOf(scope, "presenceStrip")?.contains(event.target as Node)) close({ restore: false });
  }, { signal: editorSignal() });

  const announcer = createJoinAnnouncer({
    setTimer, clearTimer,
    name: (client) => lastLabel.get(client) ?? display({ client }, { t }).label,
    announce: (said) => {
      set({ live: said.map(([change, names]) => (change === "joined"
        ? t("collab.presence.joined", { names }) : t("collab.presence.left", { names }))).join(" ") });
    },
  });
  const clientOf = (value: RosterEntry): ClientId => (typeof value === "object" && value !== null ? value.client : value);
  /** What about an entry would change a chip: its number, whether it is vouched
   *  for, and its profile. Rows are rebuilt from JSON on every frame, so object
   *  identity says nothing; this does. O(profile size), at most 2 KiB. */
  const signature = (value: RosterEntry): string => (typeof value === "object" && value !== null
    ? `${value.client}|${value.attested === true}|${value.profile ? JSON.stringify(value.profile) : ""}`
    : String(value));

  return {
    get element() {
      return elementOf<HTMLDivElement>(scope, "presenceStrip");
    },
    /** Shows the strip for a document in a room, or withdraws it. */
    show(inRoom: boolean) {
      if (inRoom === shown) return;
      shown = inRoom;
      set({ shown: inRoom });
      close({ restore: false });
      if (inRoom) { announcer.open(); render(); } else { announcer.close(); set({ live: "" }); lastLabel.clear(); }
    },
    /** A new roster. `self` is this tab's participant, `others` everyone else's;
     *  each is a participant number today, or a seam input once profiles exist. */
    update({ self = null, others = [], reconnected = false }: PresenceStripUpdate) {
      const mine = clientOf(self);
      const next = { self, others: others.filter((p) => clientOf(p) !== mine) };
      // Called on every frame, document frames included: an unchanged room costs
      // a comparison, not a repaint.
      const same = signature(self) === signature(state.self) && next.others.length === state.others.length
        && next.others.every((p, i) => signature(p) === signature(state.others[i]));
      state = next;
      if (!shown || (same && !reconnected)) return;
      if (reconnected) announcer.open();
      announcer.update(state.others.map(clientOf));
      render();
    },
    /** Re-reads every label, for a language that arrived or changed. */
    reflect: render,
  };
}
