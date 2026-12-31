/** A diff's input: the file before and after (null where it didn't exist), or a unified patch. */
export type DiffInput =
  | { path: string; previousPath?: string; before: string | null; after: string | null }
  | { patch: string; path?: string };

/** One file in a change, for DiffFileList. */
export interface DiffFile {
  path: string;
  previousPath?: string;
  added?: number;
  removed?: number;
}

/** A file in a turn's review, with each change the turn made to it. */
export interface TurnReviewFile extends DiffFile {
  changes: readonly DiffInput[];
}
