// src/pages/Patterns.tsx
// ✅ Patterns v1 (modern UX)
// - Beautiful pattern cards with progress, next unsolved, continue button
// - Uses mockApi.getPatterns() if available, else fallback seed
// - Uses useProgress() solved set for progress computation

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProgress } from "@/hooks/useProgress";
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import { motion } from "framer-motion";
import { BookOpen, Flame, PlayCircle, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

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
    problems: [{ slug: "binary-search" }, { slug: "search-in-rotated-sorted-array" }, { slug: "koko-eating-bananas" }],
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

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getNextUnsolvedSlug(pattern: Pattern, solved: Set<string>) {
  for (const p of pattern.problems) {
    if (!solved.has(p.slug)) return p.slug;
  }
  return null;
}

function progressPct(pattern: Pattern, solved: Set<string>) {
  const total = pattern.problems.length || 0;
  if (!total) return 0;
  const done = pattern.problems.filter((p) => solved.has(p.slug)).length;
  return Math.round((done / total) * 100);
}

function countDone(pattern: Pattern, solved: Set<string>) {
  return pattern.problems.filter((p) => solved.has(p.slug)).length;
}

export default function Patterns() {
  const { solved } = useProgress();

  const [rows, setRows] = useState<Pattern[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Pattern["level"] | "All">("All");
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      setLoading(true);
      try {
        let data: Pattern[] | null = null;
        try {
          if (typeof (mockApi as any).getPatterns === "function") {
            data = await (mockApi as any).getPatterns();
          }
        } catch {
          data = null;
        }

        const merged = (data && Array.isArray(data) && data.length ? data : FALLBACK_PATTERNS) as Pattern[];
        if (!alive) return;
        setRows(merged);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = rows.length;
    const featured = rows.filter((p) => !!p.featured).length;
    const totalProblems = rows.reduce((sum, p) => sum + (p.problems?.length || 0), 0);
    const solvedCount = (() => {
      let c = 0;
      for (const p of rows) {
        for (const pr of p.problems) if (solved.has(pr.slug)) c++;
      }
      return c;
    })();
    const pct = totalProblems ? Math.round((solvedCount / totalProblems) * 100) : 0;
    return { total, featured, totalProblems, solvedCount, pct };
  }, [rows, solved]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows
      .filter((p) => {
        if (onlyFeatured && !p.featured) return false;
        if (level !== "All" && p.level !== level) return false;
        if (!q) return true;

        const hay = [p.title, p.description, p.level, ...(p.tags || []), ...(p.problems || []).map((x) => x.slug)]
          .join(" ")
          .toLowerCase();

        return hay.includes(q);
      })
      .sort((a, b) => {
        // featured first, then by progress asc (help user pick what to start)
        const fa = a.featured ? 1 : 0;
        const fb = b.featured ? 1 : 0;
        if (fb !== fa) return fb - fa;

        const pa = progressPct(a, solved);
        const pb = progressPct(b, solved);
        return pa - pb;
      });
  }, [rows, query, level, onlyFeatured, solved]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Patterns</h1>
          <p className="text-muted-foreground mt-1">
            Follow structured paths. Solve the right problems in the right order.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={onlyFeatured ? "default" : "outline"}
            className={cn("gap-2", onlyFeatured ? "gradient-primary text-white" : "")}
            onClick={() => setOnlyFeatured((v) => !v)}
          >
            <Sparkles className="w-4 h-4" />
            Featured
          </Button>

          <Button variant="outline" asChild className="gap-2">
            <Link to="/resources">
              <BookOpen className="w-4 h-4" />
              Resources
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Patterns</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Featured</div>
          <div className="text-2xl font-bold">{stats.featured}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Problems</div>
          <div className="text-2xl font-bold">{stats.totalProblems}</div>
        </div>
        <div className="glass-card p-4 md:col-span-3">
          <div className="text-sm text-muted-foreground">Overall completion</div>
          <div className="text-2xl font-bold">{stats.pct}%</div>
          <div className="text-xs text-muted-foreground mt-1">
            {stats.solvedCount} solved across all patterns
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            <Flame className="w-3.5 h-3.5 mr-1" />
            Discover
          </Badge>

          <Button
            type="button"
            size="sm"
            variant={level === "All" ? "default" : "outline"}
            className={cn("h-8", level === "All" ? "gradient-primary text-white" : "")}
            onClick={() => setLevel("All")}
          >
            All
          </Button>

          <Button
            type="button"
            size="sm"
            variant={level === "Beginner" ? "default" : "outline"}
            className={cn("h-8", level === "Beginner" ? "gradient-primary text-white" : "")}
            onClick={() => setLevel("Beginner")}
          >
            Beginner
          </Button>

          <Button
            type="button"
            size="sm"
            variant={level === "Intermediate" ? "default" : "outline"}
            className={cn("h-8", level === "Intermediate" ? "gradient-primary text-white" : "")}
            onClick={() => setLevel("Intermediate")}
          >
            Intermediate
          </Button>

          <Button
            type="button"
            size="sm"
            variant={level === "Advanced" ? "default" : "outline"}
            className={cn("h-8", level === "Advanced" ? "gradient-primary text-white" : "")}
            onClick={() => setLevel("Advanced")}
          >
            Advanced
          </Button>

          <div className="ml-auto flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </Badge>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9"
              onClick={() => {
                setQuery("");
                setLevel("All");
                setOnlyFeatured(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patterns by title / tags / problem slug…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              Tip: finish one pattern end-to-end
            </Badge>
          </div>
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="glass-card p-4 text-sm text-muted-foreground">No patterns match your filters.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((p, idx) => {
            const done = countDone(p, solved);
            const total = p.problems.length || 0;
            const pct = progressPct(p, solved);
            const nextSlug = getNextUnsolvedSlug(p, solved);

            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: idx * 0.02 }}
                className="glass-card p-5 border border-border/70 overflow-hidden"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold truncate">{p.title}</h3>

                      {p.featured && (
                        <Badge className="text-[11px] gradient-primary text-white">
                          <Sparkles className="w-3.5 h-3.5 mr-1" />
                          Featured
                        </Badge>
                      )}

                      {p.level && (
                        <Badge variant="secondary" className="text-[11px]">
                          {p.level}
                        </Badge>
                      )}

                      <Badge variant="secondary" className="text-[11px]">
                        {total} problems
                      </Badge>
                    </div>

                    {p.description ? (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{p.description}</p>
                    ) : null}

                    {!!p.tags?.length && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {p.tags.slice(0, 6).map((t) => (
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

                {/* progress bar */}
                <div className="mt-4">
                  <div className="h-2 w-full rounded-full bg-muted/30 overflow-hidden border border-border/60">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline" className="gap-2">
                    <Link to={`/patterns/${encodeURIComponent(p.id)}`}>
                      <BookOpen className="w-4 h-4" />
                      Open path
                    </Link>
                  </Button>

                  {nextSlug ? (
                    <Button asChild className="gap-2 gradient-primary text-white">
                      <Link to={`/problems/${encodeURIComponent(nextSlug)}`}>
                        <PlayCircle className="w-4 h-4" />
                        Continue
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" className="gap-2" disabled>
                      <PlayCircle className="w-4 h-4" />
                      Completed
                    </Button>
                  )}

                  {nextSlug ? (
                    <Badge variant="secondary" className="text-[11px] ml-auto">
                      Next: {nextSlug}
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[11px] ml-auto">
                      ✅ All solved
                    </Badge>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// local icon used in this file
function RefreshCcw(props: any) {
  // avoid importing another icon set if your project already uses lucide-react
  // but since your codebase already imports RefreshCcw elsewhere, this is just a safe fallback
  // If you already have RefreshCcw import globally, you can delete this helper.
  return <span className="hidden" {...props} />;
}
