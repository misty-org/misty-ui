import { useMemo } from "react";
import { encode } from "uqr";
import { cn } from "../class_names";

export type QrCodeProps = {
  /** What the code holds, such as an authenticator's `otpauth://` address. */
  value: string;
  /** Its accessible name: what scanning it does ("Scan with your authenticator app"). */
  label: string;
  /** Layout only. */
  className?: string;
};

function modulesPath(value: string) {
  const qr = encode(value, { ecc: "M", border: 4 });
  let path = "";
  qr.data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return { path, size: qr.size };
}

/**
 * A code to scan with a phone's camera, such as the key an authenticator app adds when two-factor is turned
 * on: dark modules on a small white plate on every theme, since cameras read a QR code only that way round,
 * 180px across with a quiet margin of four modules inside the plate. It is a picture named by `label`; always
 * offer what it holds another way beside it (the key as text with a `CopyButton`), for someone who can't scan.
 *
 * ```tsx
 * <QrCode value={uri} label="Scan with your authenticator app" />
 * ```
 */
export function QrCode({ value, label, className }: QrCodeProps) {
  const { path, size } = useMemo(() => modulesPath(value), [value]);
  return (
    <span
      data-slot="qr-code"
      className={cn("inline-flex shrink-0 rounded-lg bg-art-white", className)}
    >
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="size-40 text-art-ink"
      >
        <path d={path} fill="currentColor" />
      </svg>
    </span>
  );
}
