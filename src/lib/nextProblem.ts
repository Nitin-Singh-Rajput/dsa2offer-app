import { DSA_ROADMAP } from "@/data/roadmap";

export function findPatternByProblemSlug(problemSlug: string) {
  return DSA_ROADMAP.find((p) => p.problems.includes(problemSlug)) ?? null;
}

export function getNextUnsolvedInPattern(
  patternId: string,
  solved: Set<string>
) {
  const pattern = DSA_ROADMAP.find((p) => p.id === patternId);
  if (!pattern) return null;

  const next = pattern.problems.find((slug) => !solved.has(slug)) ?? null;
  return next;
}

export function getNextAfterCurrentInPattern(
  patternId: string,
  currentSlug: string,
  solved: Set<string>
) {
  const pattern = DSA_ROADMAP.find((p) => p.id === patternId);
  if (!pattern) return null;

  const idx = pattern.problems.indexOf(currentSlug);
  if (idx < 0) return null;

  // prefer “next unsolved after current”
  for (let i = idx + 1; i < pattern.problems.length; i++) {
    if (!solved.has(pattern.problems[i])) return pattern.problems[i];
  }

  // else find any unsolved in the pattern
  return pattern.problems.find((s) => !solved.has(s)) ?? null;
}
