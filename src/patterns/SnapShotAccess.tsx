// T3 Code SnapShotSetupDialog (3230a8a3, MIT © 2026 T3 Tools Inc.).
// A manual OS permission check is independent from listing or capturing windows.
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
export function SnapShotAccess({
  check,
  request,
  disabled,
}: {
  check(): Promise<boolean>;
  request(): Promise<void>;
  disabled?: boolean;
}) {
  const [state, setState] = useState<
    "idle" | "missing" | "checking" | "granted" | "error"
  >("idle");
  const token = useRef(0);
  const recheck = useRef(false);
  const [busy, setBusy] = useState(false);
  const lookup = useCallback(async () => {
    const id = ++token.current;
    setBusy(true);
    setState("checking");
    try {
      const ok = await check();
      if (id === token.current) setState(ok ? "granted" : "missing");
    } catch {
      if (id === token.current) setState("error");
    } finally {
      if (id === token.current) setBusy(false);
    }
  }, [check]);
  const open = async () => {
    const id = ++token.current;
    setBusy(true);
    recheck.current = true;
    try {
      await request();
    } catch {
      if (id === token.current) {
        setState("error");
        recheck.current = false;
      }
    } finally {
      if (id === token.current) setBusy(false);
    }
  };
  useEffect(() => {
    const onFocus = () => {
      if (!recheck.current || disabled) return;
      recheck.current = false;
      void lookup();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [disabled, lookup]);
  useEffect(
    () => () => {
      ++token.current;
      recheck.current = false;
    },
    [],
  );
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
      <span role="status" aria-live="polite">
        <Text size="meta" tone="muted">
          {state === "missing"
            ? "Access needed"
            : state === "granted"
              ? "Access granted"
              : state === "error"
                ? "Couldn’t check access"
                : state === "checking"
                  ? "Checking…"
                  : ""}
        </Text>
      </span>
      {state === "missing" && (
        <Button
          size="sm"
          disabled={disabled || busy}
          onClick={() => void open()}
        >
          Open System Settings
        </Button>
      )}
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || busy}
        onClick={() => void lookup()}
      >
        {state === "idle" ? "Check access" : "Check again"}
      </Button>
    </div>
  );
}
