// SPDX-License-Identifier: Apache-2.0

import { n, t } from "./i18n";

export interface CountStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
}

export interface CountLabels {
  words: string;
  characters: string;
  paragraphs: string;
  charactersTitle: string;
  allTitle: string;
}

export function countLabels({ words, characters, charactersNoSpaces, paragraphs }: CountStats): CountLabels {
  const withSpaces = t("status.characters.withSpaces", { count: characters });
  const noSpaces = t("status.characters.noSpaces", { count: charactersNoSpaces });
  return {
    words: t("status.words", { count: words }),
    characters: t("status.characters", { count: characters }),
    paragraphs: t("status.paragraphs", { count: paragraphs }),
    charactersTitle: `${withSpaces}\n${noSpaces}`,
    allTitle: [
      t("status.words", { count: words }),
      withSpaces,
      noSpaces,
      t("status.paragraphs", { count: paragraphs }),
    ].join("\n"),
  };
}

export function pageIndicator(page: number, total: string, through: number | null = null): string {
  if (through !== null) {
    return t("status.readingPosition", { percent: n(Math.round(through * 100)) });
  }
  return t("status.pageOf", { page: n(page), total });
}

export interface ReaderBand {
  tops: ArrayLike<number>;
  heights: ArrayLike<number>;
  docHeight: number;
}

export function readerPosition(caret: ArrayLike<number> | null | undefined, band: ReaderBand | null | undefined, pages: ArrayLike<{ hTwip: number }> | null | undefined): number {
  const index = (caret?.length ? caret[0] : 1) - 1;
  const tile = pages?.[index];
  if (!band?.docHeight || !tile?.hTwip || !(index >= 0)) return 0;
  const intoTile = (caret!.length > 2 ? caret![2] : 0) * (band.heights[index] / tile.hTwip);
  return Math.min(1, Math.max(0, (band.tops[index] + intoTile) / band.docHeight));
}
