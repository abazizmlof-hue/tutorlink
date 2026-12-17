// Allowed education levels per subject slug (Algerian curriculum).
export const SUBJECT_LEVELS: Record<string, string[]> = {
  mathematics: ["primary", "middle", "secondary"],
  physics: ["middle", "secondary"],
  "natural-sciences": ["middle", "secondary"],
  arabic: ["primary", "middle", "secondary"],
  french: ["primary", "middle", "secondary"],
  english: ["primary", "middle", "secondary"],
  "history-geography": ["primary", "middle", "secondary"],
  "islamic-education": ["primary", "middle", "secondary"],
  philosophy: ["secondary"],
  "computer-science": ["middle", "secondary"],
};

/** Unknown subjects (e.g. newly added ones) are allowed in every level. */
export function isSubjectAllowedForLevel(subjectSlug: string, levelSlug: string) {
  const allowed = SUBJECT_LEVELS[subjectSlug];
  return !allowed || allowed.includes(levelSlug);
}
