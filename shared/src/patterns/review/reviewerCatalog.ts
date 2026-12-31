// Who is asked to review a pull request, and who can be.
export type ReviewerPerson = { id: number; login: string };
export type ReviewerPage = {
  viewer: ReviewerPerson | null;
  requested: ReviewerPerson[];
  candidates: ReviewerPerson[];
  hasMore: boolean;
  /** Absent on GitLab and on hosts without GitHub team support. */
  teamsAvailable?: boolean;
};
export type ReviewerChange = {
  viewer: ReviewerPerson;
  expected: ReviewerPerson[];
  person: ReviewerPerson;
  page: number;
  action: "request" | "remove";
};

type Option = { person: ReviewerPerson; page: number };
/** The pages of people and teams read so far, without the author and those already asked. */
export type ReviewerCatalog = Omit<ReviewerPage, "candidates"> & {
  page: number;
  candidates: Option[];
};
export const loginKey = (s: string) => s.trim().replace(/^@/, "").toLowerCase();
export const isTeam = (person: ReviewerPerson) => person.login.includes("/");

// GitHub assigns user IDs and team IDs independently.
export function reviewerCandidateKey(person: ReviewerPerson) {
  return (isTeam(person) ? "team:" : "user:") + person.id;
}

function identity(person: ReviewerPerson | null) {
  return person ? JSON.stringify([person.id, loginKey(person.login)]) : "";
}

// Normalize @logins and exclude duplicates, the author and existing
// requests. Only the inspected provider IDs can reach the confirmation step.
export function combineReviewers(
  source: { author: string; provider: "GitHub" | "GitLab" },
  page: number,
  result: ReviewerPage,
  previous?: ReviewerCatalog,
): ReviewerCatalog {
  const { viewer, requested, hasMore } = result;
  if (
    previous &&
    (identity(previous.viewer) !== identity(viewer) ||
      JSON.stringify(previous.requested.map(identity).sort()) !==
        JSON.stringify(requested.map(identity).sort()))
  )
    throw Error("Reviewer list changed");
  const seen = new Set([loginKey(source.author)]);
  const ids = new Set<string>();
  const teamsAvailable =
    previous?.teamsAvailable === false ? false : result.teamsAvailable;
  const candidates: Option[] = [];
  for (const person of requested) {
    seen.add(loginKey(person.login));
    ids.add(reviewerCandidateKey(person));
  }
  for (const row of [
    ...(previous?.candidates ?? []),
    ...result.candidates.map((person) => ({ person, page })),
  ]) {
    const key = loginKey(row.person.login);
    const id = reviewerCandidateKey(row.person);
    if (isTeam(row.person) && (source.provider !== "GitHub" || !teamsAvailable))
      continue;
    if (!key || seen.has(key) || ids.has(id)) continue;
    seen.add(key);
    ids.add(id);
    candidates.push(row);
  }
  return { viewer, requested, candidates, hasMore, page, teamsAvailable };
}
