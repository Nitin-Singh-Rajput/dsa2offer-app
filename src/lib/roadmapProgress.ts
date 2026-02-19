import type { PatternNode } from "@/data/roadmap";

export function patternStats(pattern: PatternNode, solved: Set<string>) {
  const total = pattern.problems.length;
  const done = pattern.problems.filter((slug) => solved.has(slug)).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const completed = total > 0 && done === total;
  return { total, done, pct, completed };
}

export function isUnlocked(
  pattern: PatternNode,
  byId: Map<string, PatternNode>,
  solved: Set<string>
) {
  const prereqs = pattern.prerequisites ?? [];
  if (prereqs.length === 0) return true;

  // unlocked only if ALL prerequisite patterns completed
  return prereqs.every((pid) => {
    const p = byId.get(pid);
    if (!p) return true; // if bad id, don't block user
    return patternStats(p, solved).completed;
  });
}
