import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import type { Difficulty, Problem, ProblemStatus, Topic } from "@/mock/types";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  Filter,
  Play,
  Search,
  SlidersHorizontal,
  ThumbsUp,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";


type SortBy = "title" | "difficulty" | "acceptance";

function safeCopy(text: string) {
  const payload = text || "";
  return (async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = payload;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch {
      return false;
    }
  })();
}

function highlight(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text;
  const before = text.slice(0, idx);
  const mid = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <span className="px-1 rounded bg-primary/15 text-primary">{mid}</span>
      {after}
    </>
  );
}

export default function Problems() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();

  const [problems, setProblems] = useState<Problem[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // state (initialized from URL for shareable filters)
  const [searchQuery, setSearchQuery] = useState(sp.get("q") || "");
  const [selectedDifficulties, setSelectedDifficulties] = useState<Difficulty[]>(
    (sp.get("diff") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) as Difficulty[]
  );
  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    (sp.get("topics") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const [selectedStatuses, setSelectedStatuses] = useState<ProblemStatus[]>(
    (sp.get("status") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) as ProblemStatus[]
  );
  const [sortBy, setSortBy] = useState<SortBy>((sp.get("sort") as SortBy) || "title");

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // sync state -> URL
  useEffect(() => {
    const params = new URLSearchParams();

    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedDifficulties.length) params.set("diff", selectedDifficulties.join(","));
    if (selectedTopics.length) params.set("topics", selectedTopics.join(","));
    if (selectedStatuses.length) params.set("status", selectedStatuses.join(","));
    if (sortBy !== "title") params.set("sort", sortBy);

    setSp(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedDifficulties, selectedTopics, selectedStatuses, sortBy]);

  useEffect(() => {
    Promise.all([mockApi.getProblems(), mockApi.getTopics()]).then(
      ([problemsData, topicsData]) => {
        setProblems(problemsData);
        setTopics(topicsData);
        setIsLoading(false);
      }
    );
  }, []);

  const topicName = useMemo(() => {
    const map = new Map<string, string>();
    topics.forEach((t) => map.set(t.id, t.name));
    return map;
  }, [topics]);

  const filteredProblems = useMemo(() => {
    let result = [...problems];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.topics.some((t) => t.toLowerCase().includes(query)) ||
          p.slug.toLowerCase().includes(query)
      );
    }

    if (selectedDifficulties.length > 0) {
      result = result.filter((p) => selectedDifficulties.includes(p.difficulty));
    }

    if (selectedTopics.length > 0) {
      result = result.filter((p) => p.topics.some((t) => selectedTopics.includes(t)));
    }

    if (selectedStatuses.length > 0) {
      result = result.filter((p) => selectedStatuses.includes(p.status));
    }

    result.sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "difficulty") {
        const order: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
        return order[a.difficulty] - order[b.difficulty];
      }
      if (sortBy === "acceptance") return b.acceptance - a.acceptance;
      return 0;
    });

    return result;
  }, [problems, searchQuery, selectedDifficulties, selectedTopics, selectedStatuses, sortBy]);

  const toggleDifficulty = (diff: Difficulty) => {
    setSelectedDifficulties((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff]
    );
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const toggleStatus = (status: ProblemStatus) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedDifficulties([]);
    setSelectedTopics([]);
    setSelectedStatuses([]);
    setSortBy("title");
  };

  const hasActiveFilters =
    searchQuery.trim() ||
    selectedDifficulties.length ||
    selectedTopics.length ||
    selectedStatuses.length ||
    sortBy !== "title";

  const getStatusIcon = (status: ProblemStatus) => {
    switch (status) {
      case "solved":
        return <CheckCircle2 className="w-5 h-5 text-success" />;
      case "attempted":
        return <AlertCircle className="w-5 h-5 text-warning" />;
      default:
        return <Circle className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const handleCopyLink = async (problem: Problem) => {
    const url = `${window.location.origin}/problems/${problem.slug}`;
    const ok = await safeCopy(url);
    if (!ok) return;
    setCopiedId(problem.id);
    window.setTimeout(() => setCopiedId(null), 1200);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={150}>
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl lg:text-3xl font-bold">Problems</h1>
          <p className="text-muted-foreground mt-1">
            Practice and master DSA with {problems.length} curated problems
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            Showing {filteredProblems.length}
          </Badge>
        </div>
      </div>

      {/* ✅ Sticky Filters Bar (lighter + premium) */}
      <div className="sticky top-3 z-20">
        <div className="rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)] p-3">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search problems, topics, slug…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11"
              />
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              {/* Difficulty */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 h-11">
                    <SlidersHorizontal className="w-4 h-4" />
                    Difficulty
                    {selectedDifficulties.length > 0 && (
                      <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                        {selectedDifficulties.length}
                      </Badge>
                    )}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Difficulty</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {(["Easy", "Medium", "Hard"] as Difficulty[]).map((diff) => (
                    <DropdownMenuCheckboxItem
                      key={diff}
                      checked={selectedDifficulties.includes(diff)}
                      onCheckedChange={() => toggleDifficulty(diff)}
                    >
                      <span className={cn(`badge-${diff.toLowerCase()}`, "mr-2")}>{diff}</span>
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Topics */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 h-11">
                    <Filter className="w-4 h-4" />
                    Topics
                    {selectedTopics.length > 0 && (
                      <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                        {selectedTopics.length}
                      </Badge>
                    )}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="max-h-64 overflow-y-auto">
                  <DropdownMenuLabel>Topics</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {topics.map((topic) => (
                    <DropdownMenuCheckboxItem
                      key={topic.id}
                      checked={selectedTopics.includes(topic.id)}
                      onCheckedChange={() => toggleTopic(topic.id)}
                    >
                      <span className="mr-2">{topic.icon}</span>
                      {topic.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Status */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 h-11">
                    Status
                    {selectedStatuses.length > 0 && (
                      <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                        {selectedStatuses.length}
                      </Badge>
                    )}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {(["solved", "attempted", "unsolved"] as ProblemStatus[]).map((status) => (
                    <DropdownMenuCheckboxItem
                      key={status}
                      checked={selectedStatuses.includes(status)}
                      onCheckedChange={() => toggleStatus(status)}
                    >
                      {getStatusIcon(status)}
                      <span className="ml-2 capitalize">{status}</span>
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Sort */}
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
                <SelectTrigger className="w-[160px] h-11">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="difficulty">Difficulty</SelectItem>
                  <SelectItem value="acceptance">Acceptance</SelectItem>
                </SelectContent>
              </Select>

              {/* Clear */}
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-2 h-11">
                  <X className="w-4 h-4" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {searchQuery.trim() && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-muted/60"
                  onClick={() => setSearchQuery("")}
                  title="Remove search"
                >
                  q: {searchQuery.trim()} <X className="w-3 h-3" />
                </Badge>
              )}

              {selectedDifficulties.map((d) => (
                <Badge
                  key={d}
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-muted/60"
                  onClick={() => toggleDifficulty(d)}
                  title="Remove difficulty"
                >
                  {d} <X className="w-3 h-3" />
                </Badge>
              ))}

              {selectedStatuses.map((s) => (
                <Badge
                  key={s}
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-muted/60"
                  onClick={() => toggleStatus(s)}
                  title="Remove status"
                >
                  {s} <X className="w-3 h-3" />
                </Badge>
              ))}

              {selectedTopics.map((t) => (
                <Badge
                  key={t}
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-muted/60"
                  onClick={() => toggleTopic(t)}
                  title="Remove topic"
                >
                  {topicName.get(t) || t} <X className="w-3 h-3" />
                </Badge>
              ))}

              {sortBy !== "title" && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-muted/60"
                  onClick={() => setSortBy("title")}
                  title="Reset sort"
                >
                  sort: {sortBy} <X className="w-3 h-3" />
                </Badge>
              )}

              <div className="ml-auto text-xs text-muted-foreground">
                {filteredProblems.length} result{filteredProblems.length === 1 ? "" : "s"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Table/Card container */}
      <div className="glass-card overflow-hidden">
        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-border">
          {filteredProblems.map((p, index) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.015 }}
              className="p-4 hover:bg-muted/15 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5">{getStatusIcon(p.status)}</div>
                  <div className="min-w-0">
                    <Link
                      to={`/problems/${p.slug}`}
                      className="font-semibold text-[15px] leading-5 hover:text-primary transition-colors block truncate"
                    >
                      {highlight(p.title, searchQuery)}
                    </Link>

                    <div className="text-[12px] text-muted-foreground/70 mt-1 truncate">
                      {p.slug}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge variant="secondary" className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30">
                        {p.difficulty}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30">
                        {p.acceptance.toFixed(1)}%
                      </Badge>
                      <Badge variant="secondary" className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30">
                        👍 {(p.likes / 1000).toFixed(1)}k
                      </Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.topics.slice(0, 3).map((t) => (
                        <Badge key={t} variant="secondary" className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30">
                          {topicName.get(t) || t}
                        </Badge>
                      ))}
                      {p.topics.length > 3 && (
                        <Badge variant="secondary" className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30">
                          +{p.topics.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-10 w-10"
                    title="Practice"
                    onClick={() => navigate(`/problems/${p.slug}`)}
                  >
                    <Play className="w-4 h-4" />
                  </Button>

                  <Button
                    size="icon"
                    variant="outline"
                    className="h-10 w-10"
                    title="Copy link"
                    onClick={() => void handleCopyLink(p)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {copiedId === p.id && <div className="mt-2 text-xs text-success">Link copied</div>}
            </motion.div>
          ))}

          {filteredProblems.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No problems found matching your criteria.</p>
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Clear filters
              </Button>
            </div>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            {/* ✅ Sticky frosted header */}
            <thead className="sticky top-0 z-10 bg-background/70 backdrop-blur border-b border-border/60">
              <tr>
                <th className="w-12 px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Difficulty
                </th>
                <th className="hidden lg:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Topics
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Acceptance
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Likes
                </th>
                {/* ✅ Compact actions */}
                <th className="w-[190px] px-4 py-3 text-right text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {filteredProblems.map((problem, index) => (
                <motion.tr
                  key={problem.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.01 }}
                  className="group hover:bg-muted/20 transition-colors"
                >
                  <td className="px-4 py-3 align-top">{getStatusIcon(problem.status)}</td>

                  <td className="px-4 py-3">
                    <Link
                      to={`/problems/${problem.slug}`}
                      className="font-semibold text-[15px] leading-5 hover:text-primary transition-colors"
                    >
                      {highlight(problem.title, searchQuery)}
                    </Link>
                    <div className="text-[12px] text-muted-foreground/70 mt-1">
                      {problem.slug}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <span className={cn(`badge-${problem.difficulty.toLowerCase()}`)}>
                      {problem.difficulty}
                    </span>
                  </td>

                  <td className="hidden lg:table-cell px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {problem.topics.slice(0, 2).map((topic) => (
                        <Badge
                          key={topic}
                          variant="secondary"
                          className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30"
                        >
                          {topicName.get(topic) || topic}
                        </Badge>
                      ))}
                      {problem.topics.length > 2 && (
                        <Badge
                          variant="secondary"
                          className="text-[11px] px-2 py-0.5 rounded-full bg-muted/30"
                        >
                          +{problem.topics.length - 2}
                        </Badge>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-muted-foreground">
                    {problem.acceptance.toFixed(1)}%
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <ThumbsUp className="w-4 h-4" />
                      <span>{(problem.likes / 1000).toFixed(1)}k</span>
                    </div>
                  </td>

                  {/* ✅ Hover actions with subtle lift */}
                  <td className="px-4 py-3 text-right align-top">
  <div className="inline-flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
    {/* Practice */}
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="h-10 w-10"
          onClick={() => navigate(`/problems/${problem.slug}`)}
          aria-label="Practice"
        >
          <Play className="w-4 h-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">Practice</TooltipContent>
    </Tooltip>

    {/* Copy link */}
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="h-10 w-10"
          onClick={() => void handleCopyLink(problem)}
          aria-label="Copy link"
        >
          <Copy className="w-4 h-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {copiedId === problem.id ? "Copied!" : "Copy link"}
      </TooltipContent>
    </Tooltip>

    {/* Open */}
    {/* <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="h-10 w-10"
          asChild
          aria-label="Open"
        >
          <Link to={`/problems/${problem.slug}`}>
            <ExternalLink className="w-4 h-4" />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">Open</TooltipContent>
    </Tooltip> */}
  </div>

  {copiedId === problem.id && (
    <div className="text-xs text-success mt-1">Link copied</div>
  )}
</td>

                </motion.tr>
              ))}
            </tbody>
          </table>

          {filteredProblems.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No problems found matching your criteria.</p>
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        Showing {filteredProblems.length} of {problems.length} problems
      </div>
    </motion.div>
    </TooltipProvider>
  );
}
