import { OptionSelect } from "../../controls/OptionSelect";
import { FramedBar } from "../../layout/FramedBar";

/** Select the checkout for review and Git actions in a conversation with multiple roots. */
export function WorkspaceCheckoutScope({
  roots,
  value,
  onChange,
}: {
  roots: readonly string[];
  value: string;
  onChange: (root: string) => void;
}) {
  if (roots.length < 2) return null;
  return (
    <FramedBar
      size="tools"
      start={
        <OptionSelect
          aria-label="Review checkout"
          value={value}
          options={[
            { value: "", label: "All folders" },
            ...roots.map((root) => ({
              value: root,
              label: <bdi dir="ltr">{root}</bdi>,
            })),
          ]}
          onValueChange={onChange}
        />
      }
    />
  );
}
