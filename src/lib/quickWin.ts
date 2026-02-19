import { DSA_ROADMAP } from "@/data/roadmap";

export type Difficulty = "Easy" | "Medium" | "Hard";

const DIFF_SCORE: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

export function getCandidatesFromPattern(patternId: string): string[] {
  const pattern = DSA_ROADMAP.find((p) => p.id === patternId);
  return pattern?.problems ?? [];
}

/**
 * Picks an unsolved candidate with the lowest difficulty score.
 * `difficultyBySlug` should be derived from your loaded problems list (mockApi results).
 */
export function pickEasiestUnsolved(
  candidates: string[],
  solved: Set<string>,
  difficultyBySlug: Map<string, Difficulty>
): string | null {
  const unsolved = candidates.filter((slugOrId) => !solved.has(slugOrId));
  if (unsolved.length === 0) return null;

  let best: string | null = null;
  let bestScore = Infinity;

  for (const slug of unsolved) {
    const d = difficultyBySlug.get(slug) ?? "Medium"; // fallback
    const score = DIFF_SCORE[d];
    if (score < bestScore) {
      bestScore = score;
      best = slug;
    }
  }

  return best;
}
