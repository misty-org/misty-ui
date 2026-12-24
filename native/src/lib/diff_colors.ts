import { createContext, useContext } from "react";

/** Green and red can look the same to some people, blue and orange don't. */
export type DiffColorScheme = "red-green" | "blue-orange";

/** What added and removed lines are drawn in, everywhere below it. */
export const DiffColors = createContext<DiffColorScheme>("red-green");

const looks = {
  "red-green": {
    added: { row: "bg-tone-added/14", text: "text-tone-added", word: "bg-tone-added/30" },
    removed: { row: "bg-tone-removed/13", text: "text-tone-removed", word: "bg-tone-removed/30" },
  },
  "blue-orange": {
    added: { row: "bg-tone-blue/14", text: "text-tone-blue", word: "bg-tone-blue/30" },
    removed: { row: "bg-tone-orange/13", text: "text-tone-orange", word: "bg-tone-orange/30" },
  },
} as const;

export const useDiffColors = () => looks[useContext(DiffColors)];
