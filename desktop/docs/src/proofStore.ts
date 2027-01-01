// SPDX-License-Identifier: Apache-2.0

import { idbCommitted, idbRequest } from "./drafts";
import type { PackProvenance, PackRecord } from "./proofPacks";

export interface StoredPack {
  packId: string;
  locale: string;
  packVersion: string;
  bytes: number;
  capabilities?: string[];
  provenance?: PackProvenance[];
  words?: number;
  installedAt?: number;
}

interface ActivePointer {
  locale: string;
  packId: string;
  packVersion: string;
  previousVersion: string;
}

interface WordsRow {
  packId: string;
  packVersion: string;
  words: string[];
}

export interface InstalledPack {
  packId: string;
  locale: string;
  packVersion: string;
  bytes: number;
  capabilities: string[];
  provenance: PackProvenance[];
  words: number;
  installedAt: number;
}

export interface ProofStore {
  installed(): Promise<InstalledPack[]>;
  words(packId: string): Promise<string[]>;
  stage(record: PackRecord): Promise<void>;
  activate(record: PackRecord, now?: number): Promise<void>;
  rollback(locale: string): Promise<string>;
  discard(packId: string): Promise<void>;
  remove(packId: string): Promise<boolean>;
  close(): void;
}

export interface ProofStoreOptions {
  indexedDB?: IDBFactory | null;
  name?: string;
}

export const PROOF_DB_NAME = "misty-docs-proofing";

export const PROOF_DB_VERSION = 1;

export const PACKS_STORE = "packs";

export const WORDS_STORE = "packWords";

export const ACTIVE_STORE = "activePack";

const KEY_SEP = "\u0000";

export function wordsKey(packId: string, packVersion: string): string {
  return `${packId}${KEY_SEP}${packVersion}`;
}

function upgrade(database: IDBDatabase) {
  if (!database.objectStoreNames.contains(PACKS_STORE)) {
    database.createObjectStore(PACKS_STORE, { keyPath: "packId" });
  }
  if (!database.objectStoreNames.contains(WORDS_STORE)) {
    database.createObjectStore(WORDS_STORE);
  }
  if (!database.objectStoreNames.contains(ACTIVE_STORE)) {
    database.createObjectStore(ACTIVE_STORE, { keyPath: "locale" });
  }
}

async function openDatabase(indexedDB: IDBFactory | null | undefined, name: string): Promise<IDBDatabase> {
  if (!indexedDB) throw new Error("this browser has no IndexedDB");
  return new Promise<IDBDatabase>((resolve, reject) => {
    const rq = indexedDB.open(name, PROOF_DB_VERSION);
    rq.onupgradeneeded = () => upgrade(rq.result);
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
    rq.onblocked = () => reject(new Error("the proofing database is blocked by another tab"));
  });
}

export async function openProofStore({
  indexedDB: idb,
  name = PROOF_DB_NAME,
}: ProofStoreOptions = {}): Promise<ProofStore> {
  const db = await openDatabase(idb, name);

  async function activeRecords(): Promise<StoredPack[]> {
    const tx = db.transaction([ACTIVE_STORE, PACKS_STORE], "readonly");
    const pointers = (await idbRequest(tx.objectStore(ACTIVE_STORE).getAll())) as ActivePointer[];
    const packs = (await idbRequest(tx.objectStore(PACKS_STORE).getAll())) as StoredPack[];
    const byId = new Map(packs.map((pack) => [pack.packId, pack]));
    const rows: StoredPack[] = [];
    for (const pointer of pointers) {
      const pack = byId.get(pointer.packId);
      if (!pack) continue;
      if (pack.packVersion !== pointer.packVersion) continue;
      rows.push(pack);
    }
    rows.sort((a, b) => (a.packId < b.packId ? -1 : a.packId > b.packId ? 1 : 0));
    return rows;
  }

  return {
    async installed(): Promise<InstalledPack[]> {
      return (await activeRecords()).map((pack) => ({
        packId: pack.packId,
        locale: pack.locale,
        packVersion: pack.packVersion,
        bytes: pack.bytes,
        capabilities: pack.capabilities ?? [],
        provenance: pack.provenance ?? [],
        words: pack.words ?? 0,
        installedAt: pack.installedAt ?? 0,
      }));
    },

    async words(packId: string): Promise<string[]> {
      const tx = db.transaction([ACTIVE_STORE, PACKS_STORE, WORDS_STORE], "readonly");
      const pack = (await idbRequest(tx.objectStore(PACKS_STORE).get(packId))) as StoredPack | undefined;
      if (!pack) return [];
      const pointer = (await idbRequest(tx.objectStore(ACTIVE_STORE).get(pack.locale))) as
        | ActivePointer
        | undefined;
      if (!pointer || pointer.packId !== packId || pointer.packVersion !== pack.packVersion) {
        return [];
      }
      const row = (await idbRequest(
        tx.objectStore(WORDS_STORE).get(wordsKey(packId, pack.packVersion)),
      )) as WordsRow | undefined;
      return row?.words ?? [];
    },

    async stage(record: PackRecord): Promise<void> {
      const tx = db.transaction(WORDS_STORE, "readwrite");
      tx.objectStore(WORDS_STORE).put(
        { packId: record.packId, packVersion: record.packVersion, words: [...record.words] },
        wordsKey(record.packId, record.packVersion),
      );
      await idbCommitted(tx);
    },

    async activate(record: PackRecord, now = 0): Promise<void> {
      const tx = db.transaction([PACKS_STORE, ACTIVE_STORE], "readwrite");
      const previous = (await idbRequest(tx.objectStore(ACTIVE_STORE).get(record.locale))) as
        | ActivePointer
        | undefined;
      tx.objectStore(PACKS_STORE).put({
        packId: record.packId,
        locale: record.locale,
        packVersion: record.packVersion,
        bytes: record.bytes,
        capabilities: [...(record.capabilities ?? [])],
        provenance: (record.provenance ?? []).map((entry) => ({ ...entry })),
        words: record.words.length,
        installedAt: now,
      });
      tx.objectStore(ACTIVE_STORE).put({
        locale: record.locale,
        packId: record.packId,
        packVersion: record.packVersion,
        previousVersion:
          previous && previous.packId === record.packId ? previous.packVersion : "",
      });
      await idbCommitted(tx);
    },

    async rollback(locale: string): Promise<string> {
      const tx = db.transaction([PACKS_STORE, ACTIVE_STORE, WORDS_STORE], "readwrite");
      const pointer = (await idbRequest(tx.objectStore(ACTIVE_STORE).get(locale))) as
        | ActivePointer
        | undefined;
      const target = pointer?.previousVersion ?? "";
      if (!pointer || !target) {
        await idbCommitted(tx);
        return "";
      }
      const row = (await idbRequest(
        tx.objectStore(WORDS_STORE).get(wordsKey(pointer.packId, target)),
      )) as WordsRow | undefined;
      if (!row) {
        await idbCommitted(tx);
        return "";
      }
      const pack = (await idbRequest(tx.objectStore(PACKS_STORE).get(pointer.packId))) as
        | StoredPack
        | undefined;
      tx.objectStore(PACKS_STORE).put({ ...pack, packVersion: target, words: row.words.length });
      tx.objectStore(ACTIVE_STORE).put({
        locale,
        packId: pointer.packId,
        packVersion: target,
        previousVersion: "",
      });
      await idbCommitted(tx);
      return target;
    },

    async discard(packId: string): Promise<void> {
      if (!packId) return;
      const tx = db.transaction([PACKS_STORE, ACTIVE_STORE, WORDS_STORE], "readwrite");
      const pack = (await idbRequest(tx.objectStore(PACKS_STORE).get(packId))) as StoredPack | undefined;
      const pointer = pack
        ? ((await idbRequest(tx.objectStore(ACTIVE_STORE).get(pack.locale))) as ActivePointer | undefined)
        : null;
      const keep = new Set(
        [
          pointer?.packVersion ? wordsKey(packId, pointer.packVersion) : "",
          pointer?.previousVersion ? wordsKey(packId, pointer.previousVersion) : "",
        ].filter(Boolean),
      );
      const keys = (await idbRequest(tx.objectStore(WORDS_STORE).getAllKeys())) as IDBValidKey[];
      for (const key of keys) {
        const name = String(key);
        if (!name.startsWith(`${packId}${KEY_SEP}`)) continue;
        if (keep.has(name)) continue;
        tx.objectStore(WORDS_STORE).delete(key);
      }
      await idbCommitted(tx);
    },

    async remove(packId: string): Promise<boolean> {
      const tx = db.transaction([PACKS_STORE, ACTIVE_STORE, WORDS_STORE], "readwrite");
      const pack = (await idbRequest(tx.objectStore(PACKS_STORE).get(packId))) as StoredPack | undefined;
      if (!pack) {
        await idbCommitted(tx);
        return false;
      }
      tx.objectStore(ACTIVE_STORE).delete(pack.locale);
      tx.objectStore(PACKS_STORE).delete(packId);
      const keys = (await idbRequest(tx.objectStore(WORDS_STORE).getAllKeys())) as IDBValidKey[];
      for (const key of keys) {
        if (String(key).startsWith(`${packId}${KEY_SEP}`)) {
          tx.objectStore(WORDS_STORE).delete(key);
        }
      }
      await idbCommitted(tx);
      return true;
    },

    close(): void {
      db.close();
    },
  };
}
