// T3 Code 3230a8a3, secret-provider-onepassword/shared/definition.ts and
// SecretProviderDialog. MIT, © 2026 T3 Tools Inc. This control only accepts
// references. Vault reads and their values remain outside the renderer.
import { useState } from "react";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { Input } from "../controls/Input";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";

const name = "[A-Za-z0-9._-](?:[A-Za-z0-9 ._-]*[A-Za-z0-9._-])?";
const pattern = new RegExp(
  "^op://" + name + "(?:/" + name + "){2,3}(?:\\?[a-z-]+=[A-Za-z0-9_-]+)?$",
);
const invalidReferenceMessage =
  "Use a 1Password reference like op://vault/item/field.";

// T3 OnePasswordAccount. Pass a single explicit --account argument to op.
export function isOnePasswordAccount(value: string) {
  return value.length <= 253 && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
}

export function isOnePasswordReference(reference: string) {
  return (
    reference.length <= 1024 &&
    pattern.test(reference) &&
    !reference
      .split("?")[0]!
      .split("/")
      .some((segment) => segment === "." || segment === "..")
  );
}

const statusText = {
  ready: "1Password confirmed access to this reference.",
  invalid: invalidReferenceMessage,
  unavailable:
    "Install or update the 1Password CLI and check your desktop version.",
  unreadable:
    "1Password couldn’t provide a usable value. Check your account, field and permissions.",
  timeout: "The 1Password check timed out. Unlock 1Password and try again.",
} as const;

export type OnePasswordCheck = keyof typeof statusText;

export function OnePasswordReference({
  reference,
  account = "",
  onAccountChange,
  onChange,
  disabled,
  checking,
  status,
  onCheck,
}: {
  reference: string;
  account?: string;
  onAccountChange?(value: string): void;
  onChange(value: string): void;
  disabled: boolean;
  checking: boolean;
  status?: OnePasswordCheck;
  onCheck(): void;
}) {
  const [rejected, setRejected] = useState(false);
  const accountValid = !account || isOnePasswordAccount(account);
  const valid = isOnePasswordReference(reference);
  const vault = reference.startsWith("op://")
    ? (reference.slice(5).split("/")[0] ?? "")
    : "";
  const inputProps = {
    disabled,
    autoComplete: "off",
    spellCheck: false,
    autoCapitalize: "none",
    "data-1p-ignore": true,
  };
  const update = (value: string) => {
    const reject =
      !!value && !value.startsWith("op://") && !"op://".startsWith(value);
    setRejected(reject);
    onChange(reject ? "" : value);
  };
  return (
    <div className="grid min-w-0 gap-2">
      <Text size="meta" tone="muted" wrap>
        Paste a reference, never the secret. Checking it may prompt you to
        unlock 1Password.
      </Text>
      {onAccountChange && (
        <Field
          label="1Password account"
          error={
            accountValid
              ? undefined
              : "Use an account shorthand, sign-in address or ID without spaces."
          }
        >
          <Input
            {...inputProps}
            placeholder="Active CLI account"
            value={account}
            onChange={(event) => onAccountChange(event.target.value)}
          />
        </Field>
      )}
      <Field
        label="1Password reference"
        error={
          rejected || (reference && !valid)
            ? invalidReferenceMessage
            : undefined
        }
      >
        <Input
          {...inputProps}
          placeholder="op://vault/item/field"
          value={reference}
          onChange={(event) => update(event.target.value)}
          onPaste={(event) => {
            event.preventDefault();
            const pasted = event.clipboardData.getData("text/plain");
            if (!isOnePasswordReference(pasted)) {
              setRejected(true);
              onChange("");
              return;
            }
            update(pasted);
          }}
        />
      </Field>
      <div className="flex min-w-0 flex-wrap items-end gap-2">
        <Field label="Vault name or ID" className="min-w-0 flex-1">
          <Input
            {...inputProps}
            value={vault}
            placeholder="Private"
            onChange={(event) => {
              const next = event.target.value;
              if (!/^[a-zA-Z0-9 ._-]*$/.test(next)) return;
              update(
                "op://" +
                  next +
                  (reference.startsWith("op://")
                    ? reference.slice(5 + vault.length)
                    : "/"),
              );
            }}
          />
        </Field>
        <Button
          disabled={!valid || !accountValid || disabled}
          onClick={onCheck}
        >
          Check reference
        </Button>
      </div>
      {checking ? (
        <PaneLoading inline label="Checking 1Password reference" />
      ) : (
        status && (
          <Text
            size="meta"
            role="status"
            tone={status === "ready" ? "muted" : "changed"}
            wrap
          >
            {statusText[status]}
          </Text>
        )
      )}
    </div>
  );
}
