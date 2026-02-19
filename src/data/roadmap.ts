export type RoadmapLevel = "beginner" | "intermediate" | "advanced";

export interface PatternNode {
  id: string;
  title: string;
  description: string;
  level: RoadmapLevel;

  prerequisites?: string[];   // pattern ids
  problems: string[];         // problem slugs
  estimatedTime: string;      // "2–3 hours"
  interviewWeight: number;    // 1–5 (importance)
  demoProblemSlug?: string;
}

export const DSA_ROADMAP: PatternNode[] = [
  {
    id: "arrays-basics",
    title: "Arrays Fundamentals",
    description:
      "Indexing, traversal, prefix sums, and basic array manipulation.",
    level: "beginner",
    problems: ["two-sum", "max-sum-subarray-size-k"],
    estimatedTime: "1–2 hours",
    interviewWeight: 5,
  },
  {
    id: "two-pointers",
    title: "Two Pointers",
    description:
      "Solve problems by maintaining left and right pointers instead of nested loops.",
    level: "beginner",
    prerequisites: ["arrays-basics"],
    problems: ["trapping-rain-water"],
    estimatedTime: "2–3 hours",
    interviewWeight: 5,
  },
  {
    id: "sliding-window",
    title: "Sliding Window",
    description:
      "Optimize contiguous subarray/substring problems using window expansion and shrinking.",
    level: "beginner",
    prerequisites: ["two-pointers"],
    problems: [
      "max-sum-subarray-size-k",
      "min-size-subarray-sum",
      "longest-substring-without-repeating-characters",
      "longest-substring-at-most-k-distinct",
      "subarrays-with-k-different-integers",
    ],
    estimatedTime: "3–4 hours",
    interviewWeight: 5,
    demoProblemSlug: "max-sum-subarray-size-k",
  },
];
