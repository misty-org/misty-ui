/** Shared signed Bot card and cross-device approval model used by desktop and phone views. */

export type BotPermissionMode = "ask" | "approved_ahead" | "bypass";

export type BotSiteScope = "my_sites" | "open_web";

export type BotSignatureStatus = "signed" | "unsigned" | "needs_resign";

export type BotApprovalDecision = "allow_once" | "allow_for_run" | "deny";

export interface BotDailyLimit {
  /** Working time cap per day, e.g. "2 hours". */
  workingTime: string;
  /** Optional daily dollar budget, e.g. "$15". */
  dollars?: string;
}

export interface BotCardSignature {
  /** Signed card revision number (e.g. 3 -> "Version 3"). */
  version: number;
  /** Device name that signed this Bot card, e.g. "MacBook Pro". */
  signerDevice: string;
  /** Optional timestamp label when signed. */
  signedAt?: string;
  /** Signature validity state; defaults to "signed". */
  status?: BotSignatureStatus;
}

export interface BotCardData {
  id?: string;
  name: string;
  /** Deterministic sprite seed for BotIcon. */
  botSeed?: string;
  /** The face the owner picked, instead of the one `botSeed` gives. */
  botVariant?: string;
  /** Optional engine mark id for AgentFace. */
  engineMark?: string;
  /** Plain-language summary of the Bot's job. */
  jobSummary: string;
  permissionMode: BotPermissionMode;
  /** Default computer where this Bot executes runs. */
  defaultDevice: string;
  /** Usual Space where this Bot collaborates. */
  usualSpace: string;
  /** Web access policy: listed owner sites or open web. */
  siteScope: BotSiteScope;
  /** Specific sites listed under the Bot's policy when siteScope is "my_sites" (or pinned sites). */
  listedSites?: readonly string[];
  /** Folders this Bot may code in. */
  folders: readonly string[];
  /** Teams this Bot is kept to. Without any, it works with every team of its Space. */
  teams: readonly string[];
  /** Daily working time and optional spend cap. */
  dailyLimit: BotDailyLimit;
  /** Plain-language summary of scheduled automations, e.g. "2 schedules, next at 09:00". */
  automationsSummary: string;
  /** Signed card provenance details. */
  signature: BotCardSignature;
}

export interface BotApprovalRequest {
  id: string;
  botName: string;
  botSeed?: string;
  /** The face the owner picked, instead of the one `botSeed` gives. */
  botVariant?: string;
  /** Plain-language question describing what the Bot wants to do. */
  question: string;
  /** Device requesting approval, e.g. "Studio Mac". */
  sourceDevice: string;
  /** Optional detail or target path/site for the requested action. */
  detail?: string;
  /** Optional warning text shown before the person decides. */
  warning?: string;
}

export function permissionModeLabel(mode: BotPermissionMode): string {
  switch (mode) {
    case "ask":
      return "Ask";
    case "approved_ahead":
      return "Approved ahead";
    case "bypass":
      return "Bypass";
  }
}

export function permissionModeTone(mode: BotPermissionMode): "blue" | "green" | "amber" {
  switch (mode) {
    case "ask":
      return "blue";
    case "approved_ahead":
      return "green";
    case "bypass":
      return "amber";
  }
}

export function siteScopeLabel(scope: BotSiteScope): string {
  return scope === "my_sites" ? "My sites" : "Open web";
}

export function formatDailyLimit(limit: BotDailyLimit): string {
  if (limit.dollars) return `${limit.workingTime}, ${limit.dollars} max`;
  return limit.workingTime;
}

export function signatureSummary(signature: BotCardSignature): string {
  const version = `Version ${signature.version}`;
  const status = signature.status ?? "signed";
  if (status === "unsigned") return `${version}, unsigned`;
  if (status === "needs_resign") {
    return `${version}, signed on ${signature.signerDevice}, needs re-sign`;
  }
  return signature.signedAt
    ? `${version}, signed on ${signature.signerDevice} (${signature.signedAt})`
    : `${version}, signed on ${signature.signerDevice}`;
}
