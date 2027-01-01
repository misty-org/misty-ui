// SPDX-License-Identifier: Apache-2.0

export interface PersonLike {
  id: string;
  name: string;
  detail?: string;
  deactivated?: boolean;
  lastSeen?: number;
}

export function foldName(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

export function duplicateNames(people: Iterable<PersonLike>): Set<string> {
  const ids = new Map<string, Set<string>>();
  for (const p of people) {
    if (!p.name) continue;
    const k = foldName(p.name);
    const s = ids.get(k) ?? new Set<string>();
    s.add(p.id);
    ids.set(k, s);
  }
  return new Set([...ids].filter(([, s]) => s.size > 1).map(([k]) => k));
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"} ago`;
  if (s < 60) return "just now";
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86400) return unit(Math.floor(s / 3600), "hour");
  if (s < 86400 * 60) return unit(Math.floor(s / 86400), "day");
  return unit(Math.floor(s / (86400 * 30)), "month");
}

export function secondLine(p: PersonLike, opts: { now?: number } = {}): string {
  if (p.detail) return p.detail;
  if (p.lastSeen) return `Last here ${timeAgo(p.lastSeen, opts.now)}`;
  return `ID …${p.id.slice(-4)}`;
}

export function nameWithDetail(p: PersonLike, dupes: Set<string>, always = false): string {
  if (!p.detail) return p.name;
  return always || dupes.has(foldName(p.name)) ? `${p.name} · ${p.detail}` : p.name;
}

export function accessNote(p: PersonLike): string | null {
  return p.deactivated ? "No longer has access" : null;
}

export function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const subscript = (n: number) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);

export function initialsById(people: Iterable<PersonLike>): Map<string, string> {
  const byIni = new Map<string, string[]>();
  for (const p of people) {
    const k = initials(p.name);
    const list = byIni.get(k) ?? [];
    if (!list.includes(p.id)) list.push(p.id);
    byIni.set(k, list);
  }
  const out = new Map<string, string>();
  for (const [k, ids] of byIni) {
    ids.sort();
    ids.forEach((id, i) => out.set(id, i === 0 ? k : k + subscript(i + 1)));
  }
  return out;
}
