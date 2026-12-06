import { cn } from "../class_names";
import { Text } from "./Text";

export type WordGridProps = {
  /** The words, in order. */
  words: readonly string[];
  /** How many columns they run down, filled one after another. Default 3. */
  columns?: 2 | 3 | 4;
  /** Layout only. */
  className?: string;
};

const columnClass = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" } as const;

/**
 * Words to write down in order, such as a recovery key's 24: each after its muted number, running down
 * one column and on into the next, in the body role, so they read and copy as a list. It only shows
 * them; the caller offers Copy. A few sentences to read in order are a `NumberedList`.
 *
 * ```tsx
 * <WordGrid words={phrase.split(" ")} />
 * ```
 */
export function WordGrid({ words, columns = 3, className }: WordGridProps) {
  const perColumn = Math.ceil(words.length / columns);
  return (
    <ol
      data-slot="word-grid"
      className={cn("grid grid-flow-col gap-x-6 gap-y-1", columnClass[columns], className)}
      style={{ gridTemplateRows: `repeat(${perColumn}, auto)` }}
    >
      {words.map((word, position) => (
        <li key={position} className="flex min-w-0 items-baseline gap-2">
          <Text as="span" size="meta" tone="muted" className="w-6 shrink-0 text-right tabular-nums" aria-hidden>
            {position + 1}
          </Text>
          <Text size="body" tone="bright">
            {word}
          </Text>
        </li>
      ))}
    </ol>
  );
}
