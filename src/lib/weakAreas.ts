import { DSA_ROADMAP } from "@/data/roadmap";

export type PatternInsight = {
  id: string;
  title: string;
  solved: number;
  total: number;
  pct: number;
  level: "weak" | "medium" | "strong";
};

export function computeWeakAreas(solved: Set<string>): PatternInsight[] {
  return DSA_ROADMAP.map((pattern) => {
    const total = pattern.problems.length;
    const solvedCount = pattern.problems.filter((s) =>
      solved.has(s)
    ).length;

    const pct = total === 0 ? 0 : Math.round((solvedCount / total) * 100);

    let level: PatternInsight["level"] = "weak";
    if (pct >= 80) level = "strong";
    else if (pct >= 40) level = "medium";

    return {
      id: pattern.id,
      title: pattern.title,
      solved: solvedCount,
      total,
      pct,
      level,
    };
  }).sort((a, b) => a.pct - b.pct); // weakest first
}
