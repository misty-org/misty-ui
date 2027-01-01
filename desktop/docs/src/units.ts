// SPDX-License-Identifier: Apache-2.0

export const TWIPS_PER_INCH = 1440;

export const EMU_PER_TWIP = 635;

export function twipsToInchText(twips: number): string {
  if (!twips) return "";
  return (twips / TWIPS_PER_INCH).toFixed(2).replace(/\.?0+$/, "");
}

export function twipsToDialogInches(twips: number): string {
  return twips < 0 ? "" : (twips / TWIPS_PER_INCH).toFixed(2).replace(/\.?0+$/, "") || "0";
}

export function inchesToTwips(text: unknown): number {
  const raw = String(text ?? "").trim();
  if (raw === "" || !Number.isFinite(Number(raw))) return 0;
  return Math.max(0, Math.round(Number(raw) * TWIPS_PER_INCH));
}

export function signedInchesToTwips(text: unknown): number {
  const raw = String(text ?? "").trim();
  if (raw === "" || !Number.isFinite(Number(raw))) return 0;
  return Math.round(Number(raw) * TWIPS_PER_INCH);
}

export function optionalInchesToTwips(text: unknown): number {
  const raw = String(text ?? "").trim();
  return raw === "" ? -1 : Math.round(Number(raw) * TWIPS_PER_INCH);
}
