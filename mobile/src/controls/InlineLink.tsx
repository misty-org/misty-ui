import type { ReactNode } from "react";
import { Text } from "../display/Text";

/** A link inside a line of text, such as the terms in a page's small print: underlined, and otherwise as the text around it. */
export function InlineLink({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <Text size={null} tone={null} weight={null} accessibilityRole="link" className="underline" onPress={onPress}>
      {children}
    </Text>
  );
}
