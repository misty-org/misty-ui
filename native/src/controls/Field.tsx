import { Eye, EyeOff } from "lucide-react-native";
import { useEffect, useState, type ReactNode, type Ref } from "react";
import { AccessibilityInfo, View, type TextInputInstance, type TextInputProps } from "react-native";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";
import { IconButton } from "./IconButton";
import { TextField } from "./TextField";

export type FieldProps = TextInputProps & {
  ref?: Ref<TextInputInstance>;
  label: string;
  /** What to know before typing. An error takes its place. */
  hint?: string;
  error?: string;
  /** A control over the field's end, such as one that shows the password. */
  end?: ReactNode;
};

/** A labelled field in a form, with what went wrong said right under it and read out by VoiceOver. */
export function Field({ label, hint, error, end, className, ...props }: FieldProps) {
  useEffect(() => {
    if (error) AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  return (
    <View className="gap-1.5">
      <Text size="meta" tone="muted" weight="medium" {...hidden()} className="px-1">{label}</Text>
      <View className="justify-center">
        <TextField
          placeholder=""
          // Return acts and leaves the cursor here, in case what was typed is refused.
          submitBehavior={props.onSubmitEditing ? "submit" : undefined}
          accessibilityHint={error ?? hint}
          {...props}
          label={label}
          className={cn("min-h-11", end ? "pr-11" : undefined, className)}
        />
        {end ? <View className="absolute right-1">{end}</View> : null}
      </View>
      {error ? <Text size="meta" tone="danger" className="px-1">{error}</Text> : hint ? <Text size="meta" tone="muted" className="px-1">{hint}</Text> : null}
    </View>
  );
}

/**
 * A password, hidden until its eye is pressed. `fresh` is for making one, so iOS offers a strong one. `foreign` is for
 * another service's password or key, which the phone shouldn't offer to save as Misty's.
 */
export function PasswordField({ fresh, foreign, ...props }: Omit<FieldProps, "end" | "secureTextEntry"> & { fresh?: boolean; foreign?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      autoComplete={foreign ? "off" : fresh ? "new-password" : "current-password"}
      // iOS shows what is typed in the clear when a hidden field has no type at all.
      textContentType={foreign ? "oneTimeCode" : fresh ? "newPassword" : "password"}
      {...props}
      secureTextEntry={!shown}
      end={<IconButton label={shown ? "Hide password" : "Show password"} icon={shown ? EyeOff : Eye} onPress={() => setShown(!shown)} />}
    />
  );
}
