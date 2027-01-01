// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";

export type RunningBand = "header" | "footer";

export interface PageNumberPosition {
  readonly command: string;
  readonly band: RunningBand;
  readonly align: "left" | "center" | "right";
  readonly labelKey: string;
}

export interface BandCommand {
  readonly command: string;
  readonly band: RunningBand;
  readonly action: "link" | "remove";
}

export interface RunningLinkState {
  section: number;
  kind: "first" | "even" | "default";
  linked: boolean | null;
  shown: boolean;
}

export interface BandLabelState {
  sectionCount?: number;
  section: number;
  headerLinked?: boolean;
  footerLinked?: boolean;
}

export const PAGE_NUMBER_POSITIONS: readonly PageNumberPosition[] = Object.freeze([
  Object.freeze({ command: "layout.pageNumber.topLeft", band: "header", align: "left", labelKey: "pageNumber.topLeft" }),
  Object.freeze({ command: "layout.pageNumber.topCenter", band: "header", align: "center", labelKey: "pageNumber.topCenter" }),
  Object.freeze({ command: "layout.pageNumber.topRight", band: "header", align: "right", labelKey: "pageNumber.topRight" }),
  Object.freeze({ command: "layout.pageNumber.bottomLeft", band: "footer", align: "left", labelKey: "pageNumber.bottomLeft" }),
  Object.freeze({ command: "layout.pageNumber.bottomCenter", band: "footer", align: "center", labelKey: "pageNumber.bottomCenter" }),
  Object.freeze({ command: "layout.pageNumber.bottomRight", band: "footer", align: "right", labelKey: "pageNumber.bottomRight" }),
]);

export const PAGE_OF_TOTAL: PageNumberPosition = Object.freeze({
  command: "layout.pageNumber.pageOfTotal",
  band: "footer",
  align: "center",
  labelKey: "pageNumber.pageOfTotal",
});

export function splitPageOfTotal(pattern: unknown): { before: string; between: string; after: string } {
  const text = typeof pattern === "string" ? pattern : "";
  const page = text.indexOf("{page}");
  const pages = text.indexOf("{pages}");
  if (page < 0 || pages < 0 || pages < page) return { before: "Page ", between: " of ", after: "" };
  return {
    before: text.slice(0, page),
    between: text.slice(page + "{page}".length, pages),
    after: text.slice(pages + "{pages}".length),
  };
}

export const BAND_COMMANDS: readonly BandCommand[] = Object.freeze([
  Object.freeze({ command: "layout.header.linkToPrevious", band: "header", action: "link" }),
  Object.freeze({ command: "layout.footer.linkToPrevious", band: "footer", action: "link" }),
  Object.freeze({ command: "layout.header.remove", band: "header", action: "remove" }),
  Object.freeze({ command: "layout.footer.remove", band: "footer", action: "remove" }),
]);

export function parseLinkState(raw: unknown): RunningLinkState | null {
  if (typeof raw !== "string" || raw === "null") return null;
  try {
    const state: unknown = JSON.parse(raw);
    if (!state || typeof state !== "object") return null;
    const fields = state as { section?: unknown; kind?: unknown; linked?: unknown; shown?: unknown };
    return {
      section: Number(fields.section) || 1,
      kind: fields.kind === "first" || fields.kind === "even" ? fields.kind : "default",
      linked: fields.linked === true ? true : fields.linked === false ? false : null,
      shown: fields.shown === true,
    };
  } catch {
    return null;
  }
}

export function bandCommandLabel(
  row: Pick<BandCommand, "band" | "action">,
  state: Pick<RunningLinkState, "linked"> | null | undefined,
): string {
  if (row.action === "remove") {
    return row.band === "header" ? t("headerFooter.removeHeader") : t("headerFooter.removeFooter");
  }
  const on = state?.linked === true;
  if (row.band === "header") {
    return on ? t("headerFooter.linkHeaderOn") : t("headerFooter.linkHeaderOff");
  }
  return on ? t("headerFooter.linkFooterOn") : t("headerFooter.linkFooterOff");
}

export function bandCommandReason(
  row: Pick<BandCommand, "band" | "action">,
  state: Pick<RunningLinkState, "linked" | "shown"> | null | undefined,
): string {
  if (!state) return t("command.needsDocument");
  if (row.action === "link" && state.linked === null) return t("headerFooter.firstSectionNoPrevious");
  if (row.action === "remove" && !state.shown) {
    return row.band === "header" ? t("headerFooter.noHeaderToRemove") : t("headerFooter.noFooterToRemove");
  }
  return "";
}

export function bandLabel(band: string, bands: BandLabelState | null | undefined): string {
  const header = band === "header";
  if (!bands || (bands.sectionCount ?? 1) <= 1) {
    return header ? t("runningBand.header") : t("runningBand.footer");
  }
  const linked = header ? bands.headerLinked : bands.footerLinked;
  const number = bands.section;
  if (linked) {
    return header
      ? t("runningBand.headerSectionLinked", { number })
      : t("runningBand.footerSectionLinked", { number });
  }
  return header ? t("runningBand.headerSection", { number }) : t("runningBand.footerSection", { number });
}
