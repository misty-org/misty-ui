import { Checkbox } from "../controls/Checkbox";
import { Text } from "../display/Text";

/** Review the destinations again whenever a user selects a different clone. */
export function ComparisonFileConsent({
  providers,
  fileCount,
  disabled,
  checked,
  onChange,
}: {
  providers: string;
  fileCount: number;
  disabled: boolean;
  checked: boolean;
  onChange(checked: boolean): void;
}) {
  return (
    <label className="flex min-w-0 cursor-pointer items-start gap-2">
      <Checkbox
        disabled={disabled}
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <Text size="control" wrap>
        Allow {providers} to use this prompt
        {fileCount
          ? ", checkout and " +
            fileCount +
            (fileCount === 1 ? " attached file" : " attached files")
          : " and checkout"}
        . Each model may send {fileCount ? "files, code and " : "code and "}its
        agent instructions to its provider.
      </Text>
    </label>
  );
}
