/** What an agent is doing at its desk, which decides how its figure moves and where it looks. */
export type OfficeAct = "write" | "read" | "run";

/** `done` and `failed` are results the person hasn't seen yet. `offline` waits for its computer. */
export type OfficeState = "working" | "needs_you" | "done" | "failed" | "idle" | "offline";

export interface OfficeAgent {
  id: string;
  name: string;
  /** The agent's id for its logo on the laptop, such as `claude`. */
  engine?: string;
  /** A Bot has its own face on the laptop instead of a logo. */
  bot?: boolean;
  /** A Bot's chosen face (`mascot:…`, a sprite's id, or a picture). Left out, `id` picks one. */
  face?: string;
  state: OfficeState;
  act?: OfficeAct;
  /** The short line under the name: "Editing CartSummary.tsx". */
  doing: string;
  /** What it asks the person, shown over its head. */
  asks?: string;
  /** Helpers it started that are still at work. */
  helpers?: number;
}

export interface OfficeRoom {
  id: string;
  name: string;
  agents: readonly OfficeAgent[];
  /** Offers an empty desk for a new agent while there is space for one. */
  offersNew?: boolean;
}

/** One computer. */
export interface OfficeBuilding {
  id: string;
  name: string;
  portable?: boolean;
  offline?: boolean;
  /** Rooms with someone in them, always in the same order. */
  rooms: readonly OfficeRoom[];
  /** The names of the rooms with nobody in them. */
  quiet: readonly string[];
}

/** Something one agent sent another just now. */
export interface OfficeMessage {
  id: string;
  from: string;
  to: string;
}

/** How many idle agents the lounge has a seat for: four on the sofa and two at the table. */
export const officeSeats = 6;
