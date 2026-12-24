/** What someone writes on lines of a file, before it is posted or kept. */
export type PRLineDraft = {
  path: string;
  left: boolean;
  line: number;
  startLine?: number;
  body: string;
};

export interface PRLineNote extends PRLineDraft {
  id: string;
  author: string;
  resolved?: boolean;
  threadId?: string;
  /** null denotes page one. Absence means this is not a thread root. */
  threadCursor?: string | null;
}
