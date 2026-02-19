// src/pages/PatternDetail.tsx
// ✅ Pattern Detail v1
// - Shows ordered problems list with solved state
// - CTA: Continue (next unsolved) + Start from beginning
// - Uses mockApi.getPattern(id) if available, else falls back to FALLBACK_PATTERNS (same as Patterns page)
// - Nice UX: sticky header inside page, progress bar, filter to show only unsolved

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProgress } from "@/hooks/useProgress";
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Flame,
  PlayCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

type Pattern = {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  level?: "Beginner" | "Intermediate" | "Advanced";
  problems: Array<{ slug: string; title?: string; difficulty?: string; topics?: string[] }>;
  featured?: boolean;
};

const FALLBACK_PATTERNS: Pattern[] = [
  {
    id: "two-pointers",
    title: "Two Pointers",
    description: "Move pointers with invariants. Crush arrays/strings in O(n).",
    tags: ["arrays", "strings", "sliding window", "greedy"],
    level: "Beginner",
    featured: true,
    problems: [
      { slug: "two-sum" },
      { slug: "valid-palindrome" },
      { slug: "container-with-most-water" },
      { slug: "three-sum" },
      { slug: "remove-duplicates-from-sorted-array" },
    ],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    description: "Classic binary search + binary search on answer (BSOA).",
    tags: ["monotonicity", "templates"],
    level: "Intermediate",
    featured: true,
    problems: [
      { slug: "binary-search" },
      { slug: "search-in-rotated-sorted-array" },
      { slug: "koko-eating-bananas" },
    ],
  },
  {
    id: "dynamic-programming",
    title: "Dynamic Programming",
    description: "Transitions, state definition, memo → tabulation → space opt.",
    tags: ["dp", "memoization", "tabulation"],
    level: "Intermediate",
    problems: [{ slug: "climbing-stairs" }, { slug: "house-robber" }, { slug: "coin-change" }],
  },
  {
    id: "graphs",
    title: "Graphs",
    description: "BFS/DFS, shortest paths, topo sort — the essential toolbox.",
    tags: ["bfs", "dfs", "dijkstra", "topo"],
    level: "Intermediate",
    problems: [{ slug: "number-of-islands" }, { slug: "course-schedule" }, { slug: "network-delay-time" }],
  },
];

function getNextUnsolvedSlug(pattern: Pattern, solved: Set<string>) {
  for (const p of pattern.problems) {
    if (!solved.has(p.slug)) return p.slug;
  }
  return null;
}

function countDone(pattern: Pattern, solved: Set<string>) {
  return pattern.problems.filter((p) => solved.has(p.slug)).length;
}

function progressPct(pattern: Pattern, solved: Set<string>) {
  const total = pattern.problems.length || 0;
  if (!total) return 0;
  const done = countDone(pattern, solved);
  return Math.round((done / total) * 100);
}

export default function PatternDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { solved } = useProgress();

  const [loading, setLoading] = useState(true);
  const [pattern, setPattern] = useState<Pattern | null>(null);

  const [query, setQuery] = useState("");
  const [onlyUnsolved, setOnlyUnsolved] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      if (!id) return;
      setLoading(true);
      try {
        let data: Pattern | null = null;

        try {
          if (typeof (mockApi as any).getPattern === "function") {
            data = await (mockApi as any).getPattern(id);
          }
        } catch {
          data = null;
        }

        if (!data) {
          data = FALLBACK_PATTERNS.find((p) => String(p.id) === String(id)) ?? null;
        }

        if (!alive) return;
        setPattern(data);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [id]);

  const done = useMemo(() => (pattern ? countDone(pattern, solved) : 0), [pattern, solved]);
  const total = pattern?.problems?.length || 0;
  const pct = useMemo(() => (pattern ? progressPct(pattern, solved) : 0), [pattern, solved]);
  const nextSlug = useMemo(() => (pattern ? getNextUnsolvedSlug(pattern, solved) : null), [pattern, solved]);

  const filteredProblems = useMemo(() => {
    if (!pattern) return [];
    const q = query.trim().toLowerCase();

    return pattern.problems.filter((p) => {
      if (onlyUnsolved && solved.has(p.slug)) return false;
      if (!q) return true;

      const hay = [p.slug, p.title, p.difficulty, ...(p.topics || [])].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [pattern, query, onlyUnsolved, solved]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!pattern) {
    return (
      <div className="text-center py-14">
        <div className="text-xl font-semibold">Pattern not found</div>
        <div className="text-sm text-muted-foreground mt-2">This path doesn’t exist.</div>
        <div className="mt-4">
          <Button variant="outline" onClick={() => navigate("/patterns")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to patterns
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Top */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Button variant="ghost" className="px-0 gap-2 mb-2" asChild>
            <Link to="/patterns">
              <ArrowLeft className="w-4 h-4" />
              Back to patterns
            </Link>
          </Button>

          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl lg:text-3xl font-bold">{pattern.title}</h1>

            {pattern.featured && (
              <Badge className="text-[11px] gradient-primary text-white">
                <Sparkles className="w-3.5 h-3.5 mr-1" />
                Featured
              </Badge>
            )}

            {pattern.level && (
              <Badge variant="secondary" className="text-[11px]">
                {pattern.level}
              </Badge>
            )}

            <Badge variant="secondary" className="text-[11px]">
              {total} problems
            </Badge>
          </div>

          {pattern.description ? (
            <p className="text-muted-foreground mt-2 max-w-3xl">{pattern.description}</p>
          ) : null}

          {!!pattern.tags?.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {pattern.tags.slice(0, 10).map((t) => (
                <Badge key={t} variant="secondary" className="text-[11px]">
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 text-right">
          <div className="text-2xl font-bold">{pct}%</div>
          <div className="text-xs text-muted-foreground">
            {done}/{total} solved
          </div>
        </div>
      </div>

      {/* Progress bar + CTA */}
      <div className="glass-card p-4 border border-border/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px]">
              <Flame className="w-3.5 h-3.5 mr-1" />
              Progress
            </Badge>

            <div className="text-sm font-medium">
              {done} solved • {Math.max(0, total - done)} remaining
            </div>
          </div>

          <div className="flex items-center gap-2">
            {nextSlug ? (
              <Button asChild className="gap-2 gradient-primary text-white">
                <Link to={`/problems/${encodeURIComponent(nextSlug)}`}>
                  <PlayCircle className="w-4 h-4" />
                  Continue
                </Link>
              </Button>
            ) : (
              <Button variant="outline" disabled className="gap-2">
                <PlayCircle className="w-4 h-4" />
                Completed
              </Button>
            )}

            {pattern.problems[0]?.slug ? (
              <Button asChild variant="outline" className="gap-2">
                <Link to={`/problems/${encodeURIComponent(pattern.problems[0].slug)}`}>
                  Start from beginning
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-3 h-2 w-full rounded-full bg-muted/30 overflow-hidden border border-border/60">
          <div className="h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            <Flame className="w-3.5 h-3.5 mr-1" />
            Filter
          </Badge>

          <Button
            type="button"
            size="sm"
            variant={!onlyUnsolved ? "default" : "outline"}
            className={cn("h-8", !onlyUnsolved ? "gradient-primary text-white" : "")}
            onClick={() => setOnlyUnsolved(false)}
          >
            All
          </Button>

          <Button
            type="button"
            size="sm"
            variant={onlyUnsolved ? "default" : "outline"}
            className={cn("h-8", onlyUnsolved ? "gradient-primary text-white" : "")}
            onClick={() => setOnlyUnsolved(true)}
          >
            Unsolved
          </Button>

          <div className="ml-auto flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              {filteredProblems.length} shown
            </Badge>

            <Button
              size="sm"
              variant="outline"
              className="h-9"
              onClick={() => {
                setQuery("");
                setOnlyUnsolved(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by slug / title / topic…"
            className="pl-9"
          />
        </div>
      </div>

      {/* Problems list */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="divide-y divide-border">
          {filteredProblems.map((p, idx) => {
            const isDone = solved.has(p.slug);

            return (
              <motion.div
                key={p.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: idx * 0.01 }}
                className="px-4 py-3 bg-background/40 hover:bg-muted/20 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground shrink-0" />
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-sm font-semibold truncate">{p.title || p.slug}</div>

                      <Badge variant="secondary" className="text-[11px]">
                        #{idx + 1}
                      </Badge>

                      <Badge
                        variant="secondary"
                        className={cn("text-[11px]", isDone ? "text-success" : "")}
                      >
                        {isDone ? "Solved" : "Unsolved"}
                      </Badge>

                      {p.difficulty ? (
                        <Badge variant="secondary" className="text-[11px]">
                          {p.difficulty}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="text-xs text-muted-foreground truncate">{p.slug}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button asChild variant="outline" size="sm" className="h-8">
                    <Link to={`/problems/${encodeURIComponent(p.slug)}`}>Open</Link>
                  </Button>

                  {!isDone ? (
                    <Button asChild size="sm" className="h-8 gradient-primary text-white gap-2">
                      <Link to={`/problems/${encodeURIComponent(p.slug)}`}>
                        <PlayCircle className="w-4 h-4" />
                        Solve
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
