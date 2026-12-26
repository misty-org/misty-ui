// Reading, starting and restoring a page's document without an editor.
import { getSchema, type JSONContent } from "@tiptap/core";
import {
  prosemirrorJSONToYXmlFragment,
  updateYFragment,
  yXmlFragmentToProsemirrorJSON,
} from "@tiptap/y-tiptap";
import * as Y from "yjs";
import { canvasToPage } from "./convert";
import { PAGE_FIELD, pageSchema } from "./schema";

let made: ReturnType<typeof getSchema> | null = null;
export const pageDocSchema = () => (made ??= getSchema(pageSchema()));

export const pageFragment = (doc: Y.Doc) => doc.getXmlFragment(PAGE_FIELD);

/** The page's blocks. A canvas nobody opened since pages came is read as the page it will be. */
export function pageJSON(doc: Y.Doc): JSONContent {
  const page = pageFragment(doc);
  if (page.length) return yXmlFragmentToProsemirrorJSON(page) as JSONContent;
  const canvas = doc.getXmlFragment("content");
  return canvasToPage(
    canvas.length ? (yXmlFragmentToProsemirrorJSON(canvas) as JSONContent) : { type: "doc" },
  );
}

/** FNV-1a, 32 bits. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let at = 0; at < text.length; at++) {
    value = Math.imul(value ^ text.charCodeAt(at), 0x01000193);
  }
  return value >>> 0;
}

/** Gives a document its blocks the first time it opens as a page. Two people who open it at the
 *  same moment write the very same change, so nothing appears twice. */
export function startPage(doc: Y.Doc) {
  if (pageFragment(doc).length) return;
  const json = pageJSON(doc);
  const fresh = new Y.Doc();
  fresh.clientID = hash(JSON.stringify(json));
  prosemirrorJSONToYXmlFragment(pageDocSchema(), json, pageFragment(fresh));
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(fresh), "page-start");
  fresh.destroy();
}

/** A page that already says something, for a file nobody has opened yet. */
export function newPage(title: string, rows: JSONContent[]): Y.Doc {
  const doc = new Y.Doc();
  doc.getMap("meta").set("title", title);
  if (rows.length) {
    prosemirrorJSONToYXmlFragment(
      pageDocSchema(),
      { type: "doc", content: rows },
      pageFragment(doc),
    );
  }
  startPage(doc);
  return doc;
}

/** A document of its own out of a saved state, for looking at an older version. */
export function pageFromState(state: Uint8Array): Y.Doc {
  const doc = new Y.Doc();
  Y.applyUpdate(doc, state);
  startPage(doc);
  return doc;
}

const KEPT = ["databases", "boards", "sheets", "assets"] as const;
const plain = (value: unknown) =>
  JSON.stringify(value instanceof Y.AbstractType ? value.toJSON() : (value ?? null));

/** Puts an older state back as an ordinary edit. The title and the comments stay as they are. */
export function restorePage(doc: Y.Doc, state: Uint8Array) {
  const old = pageFromState(state);
  try {
    const node = pageDocSchema().nodeFromJSON(pageJSON(old));
    doc.transact(() => {
      for (const name of KEPT) {
        const from = old.getMap<unknown>(name);
        const to = doc.getMap<unknown>(name);
        for (const key of [...to.keys()]) if (!from.has(key)) to.delete(key);
        from.forEach((value, key) => {
          if (to.has(key) && plain(value) === plain(to.get(key))) return;
          to.set(key, value instanceof Y.AbstractType ? value.clone() : value);
        });
      }
      updateYFragment(doc, pageFragment(doc), node, { mapping: new Map(), isOMark: new Map() });
    }, "page-restore");
  } finally {
    old.destroy();
  }
}
