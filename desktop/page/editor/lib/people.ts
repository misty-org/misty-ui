// SPDX-License-Identifier: Apache-2.0

import type * as Y from "yjs";
import { USER_PALETTE, duplicateNames, foldName, initialsById, type CanvasUser } from "../../ui/index";
import { createStore, type Store } from "./store";

export interface PeopleConfig {
  members?: (q: string) => Promise<CanvasUser[] | null>;
  me: CanvasUser;
}

const SEARCH_TTL = 30_000;

export function colorOf(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return USER_PALETTE[h % (USER_PALETTE.length - 1)];
}

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

export function toUser(v: Record<string, unknown>): CanvasUser | null {
  const id = str(v.id);
  if (!id) return null;
  return {
    id,
    name: str(v.name) ?? id,
    color: str(v.color) ?? colorOf(id),
    avatar: str(v.avatar),
    detail: str(v.detail),
    lastSeen: typeof v.lastSeen === "number" ? v.lastSeen : undefined,
  };
}

export class People {
  readonly version: Store<number> = createStore(0);
  loaded: boolean;
  private members = new Map<string, CanvasUser>();
  private docPeople = new Map<string, CanvasUser>();
  private peers = new Map<string, CanvasUser>();
  private searchCache = new Map<string, { at: number; list: CanvasUser[] }>();
  private derived: { dupes: Set<string>; initials: Map<string, string> } | null = null;
  private off: (() => void) | null = null;

  constructor(readonly cfg: PeopleConfig, doc?: Y.Doc) {
    this.loaded = !cfg.members;
    this.members.set(cfg.me.id, cfg.me);
    if (doc) this.watchDoc(doc);
    if (cfg.members) void this.load();
  }

  private changed() {
    this.derived = null;
    this.version.set((v) => v + 1);
  }

  subscribe(fn: () => void): () => void {
    return this.version.subscribe(fn);
  }

  destroy() {
    this.off?.();
  }

  private async fetchMembers(q: string): Promise<CanvasUser[] | null> {
    try {
      const list = await this.cfg.members?.(q);
      return list ? list.map((u) => toUser(u as unknown as Record<string, unknown>)).filter((u): u is CanvasUser => !!u) : null;
    } catch {
      return null;
    }
  }

  private async load() {
    const list = await this.fetchMembers("");
    if (list) {
      const next = new Map<string, CanvasUser>([[this.cfg.me.id, this.cfg.me]]);
      for (const u of list) next.set(u.id, u.id === this.cfg.me.id ? { ...this.cfg.me, ...u, color: this.cfg.me.color } : u);
      this.members = next;
      this.loaded = true;
    }
    this.changed();
  }

  private watchDoc(doc: Y.Doc) {
    const map = doc.getMap<Record<string, unknown>>("people");
    const read = () => {
      this.docPeople.clear();
      map.forEach((v, id) => {
        const u = v && typeof v === "object" ? toUser({ ...v, id }) : null;
        if (u) this.docPeople.set(id, u);
      });
      this.changed();
    };
    map.observe(read);
    read();
    this.off = () => map.unobserve(read);
  }

  setPeers(list: CanvasUser[]) {
    const next = new Map(list.map((u) => [u.id, u]));
    const key = (m: Map<string, CanvasUser>) => JSON.stringify([...m.values()].map((u) => [u.id, u.name, u.detail, u.avatar, u.color]));
    if (key(next) === key(this.peers)) return;
    this.peers = next;
    this.changed();
  }

  isMember(id: string): boolean {
    return this.members.has(id) || this.peers.has(id);
  }

  get(id: string, snapshot?: string | null): CanvasUser {
    if (id === this.cfg.me.id) return this.members.get(id) ?? this.cfg.me;
    const m = this.members.get(id) ?? this.peers.get(id);
    const d = this.docPeople.get(id);
    if (m) return d?.lastSeen && !m.lastSeen ? { ...m, lastSeen: d.lastSeen } : m;
    if (!this.loaded && d) return d;
    return { id, name: snapshot || d?.name || id, color: colorOf(id), deactivated: this.loaded || undefined };
  }

  private allKnown(): CanvasUser[] {
    const ids = new Set([...this.members.keys(), ...this.peers.keys(), ...this.docPeople.keys()]);
    return [...ids].map((id) => this.get(id));
  }

  private derive() {
    if (!this.derived) {
      const all = this.allKnown();
      this.derived = { dupes: duplicateNames(all), initials: initialsById(all) };
    }
    return this.derived;
  }

  dupes(): Set<string> {
    return this.derive().dupes;
  }

  isDuplicate(name: string): boolean {
    return this.derive().dupes.has(foldName(name));
  }

  initialsOf(id: string, name: string): string {
    return this.derive().initials.get(id) ?? initialsFallback(name);
  }

  pickable(): CanvasUser[] {
    const out = new Map<string, CanvasUser>();
    if (!this.loaded) for (const id of this.docPeople.keys()) out.set(id, this.get(id));
    for (const id of new Set([...this.members.keys(), ...this.peers.keys()])) out.set(id, this.get(id));
    return [...out.values()].filter((u) => !u.deactivated);
  }

  async search(q: string): Promise<CanvasUser[]> {
    const fq = foldName(q);
    const out = new Map<string, CanvasUser>();
    for (const u of this.pickable()) out.set(u.id, u);
    for (const h of await this.hostSearch(q)) if (!out.has(h.id)) out.set(h.id, h);
    return [...out.values()]
      .filter((u) => !fq || foldName(u.name).includes(fq) || (u.detail ? foldName(u.detail).includes(fq) : false))
      .sort((a, b) => foldName(a.name).localeCompare(foldName(b.name)) || (a.detail ?? "").localeCompare(b.detail ?? "") || a.id.localeCompare(b.id));
  }

  private async hostSearch(q: string): Promise<CanvasUser[]> {
    if (!this.cfg.members || !q) return [];
    const hit = this.searchCache.get(q);
    if (hit && Date.now() - hit.at < SEARCH_TTL) return hit.list;
    const list = (await this.fetchMembers(q)) ?? [];
    this.searchCache.set(q, { at: Date.now(), list });
    return list;
  }
}

function initialsFallback(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export const peopleRef: { current: People | null } = { current: null };
export const peopleChanged = createStore(0);

export function setPeople(p: People | null) {
  peopleRef.current = p;
  peopleChanged.set((v) => v + 1);
}
