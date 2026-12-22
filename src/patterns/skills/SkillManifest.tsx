import { Text } from "../../display/Text";

export function ManifestSource({ source }: { source: string }) {
  return (
    <Text
      as="div"
      aria-label="SKILL.md source"
      size="meta"
      wrap
      className="max-h-80 select-text overflow-y-auto whitespace-pre-wrap rounded-md border border-charcoal-border bg-charcoal-card p-3 font-mono"
    >
      {source}
    </Text>
  );
}
