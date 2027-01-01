// SPDX-License-Identifier: Apache-2.0

import type { Editor } from "@tiptap/core";
import type * as Y from "yjs";
import type { BlockEnv, CanvasUser } from "../../../ui/index";

const place = () => import("./place");

export function blockActions(
  editor: Editor,
  _doc: Y.Doc,
  _users: () => CanvasUser[],
  fail: (m: string) => void,
): Pick<BlockEnv, "dbActions"> {
  const run = (f: (m: typeof import("./place")) => unknown) =>
    void place().then(f).catch(() => fail("That block couldn't load. Check your connection and try again."));
  return {
    dbActions: {
      chart: (id) => run((m) => m.chartFromDb(editor, id)),
    },
  };
}
