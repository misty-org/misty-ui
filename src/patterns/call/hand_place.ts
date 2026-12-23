function ordinal(place: number): string {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  return `${place}${["th", "st", "nd", "rd"][place % 10] ?? "th"}`;
}

/** A raised hand in words, with where it stands in line while more than one is up. */
export const handWords = (place?: number) => (place ? `Hand raised, ${ordinal(place)} in line` : "Hand raised");
