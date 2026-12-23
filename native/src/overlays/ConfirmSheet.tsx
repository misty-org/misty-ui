import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { ButtonPair } from "../controls/ButtonPair";
import { Text } from "../display/Text";
import { BottomSheet } from "./BottomSheet";

/**
 * Asks before something happens. `onConfirm` may take a while: its button spins, the sheet stays
 * until it is done, and what went wrong is said in the sheet.
 */
export function ConfirmSheet({
  open,
  onClose,
  title,
  body,
  confirm,
  danger,
  cancel = "Cancel",
  disabled,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: string;
  /** What the button does, in a word or two. */
  confirm: string;
  danger?: boolean;
  cancel?: string;
  disabled?: boolean;
  onConfirm: () => unknown;
  /** Given a function, it gets what the button does, for a field's Return key. */
  children?: ReactNode | ((submit: () => void) => ReactNode);
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setProblem(undefined);
  }
  const close = () => {
    if (!busy) onClose();
  };
  const act = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    if (!busy && !disabled) void act();
  };
  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={title}
      footer={
        <ButtonPair className="px-3 pt-4">
          <Button size="lg" variant="quiet" label={cancel} disabled={busy} onPress={close} />
          <Button size="lg" variant={danger ? "danger" : "primary"} label={confirm} busy={busy} disabled={disabled} onPress={submit} />
        </ButtonPair>
      }
    >
      {body ? <Text tone="muted" className="px-4">{body}</Text> : null}
      {children ? <View className="gap-4 px-3 pt-3">{typeof children === "function" ? children(submit) : children}</View> : null}
      {problem ? <Text size="meta" tone="danger" className="px-4 pt-3">{problem}</Text> : null}
    </BottomSheet>
  );
}
