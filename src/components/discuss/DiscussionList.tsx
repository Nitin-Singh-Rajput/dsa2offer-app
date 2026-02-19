// src/components/discuss/DiscussionList.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  Filter,
  RefreshCcw,
  Search,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import DiscussionComposer from "./DiscussionComposer";
import DiscussionThreadCard from "./DiscussionThreadCard";
import { mockDiscussions } from "./mockDiscussions";
import type { DiscussionTag, DiscussionThread } from "./types";

type SortMode = "top" | "latest";

const TAGS: Array<{ value: "all" | DiscussionTag; label: string; icon?: any }> = [
  { value: "all", label: "All" },
  { value: "approach", label: "Approach", icon: Sparkles },
  { value: "optimization", label: "Optimization", icon: Zap },
  { value: "question", label: "Question" },
  { value: "bug", label: "Bug" },
];

function formatRelative(ts: number): string {
  if (!Number.isFinite(ts)) return "—";
  const diff = Math.max(0, Date.now() - ts);

  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;

  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;

  return new Date(ts).toLocaleDateString();
}

export default function DiscussionList({ problemSlug }: { problemSlug: string }) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [sort, setSort] = useState<SortMode>("top");
  const [tagFilter, setTagFilter] = useState<"all" | DiscussionTag>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const [threads, setThreads] = useState<DiscussionThread[]>(
    mockDiscussions.filter((d) => d.problemSlug === problemSlug)
  );

  const stats = useMemo(() => {
    const total = threads.length;
    const replies = threads.reduce((s, t) => s + (t.replies?.length ?? 0), 0);
    const top = threads.reduce((m, t) => Math.max(m, t.votes || 0), 0);
    const last = threads.reduce((m, t) => Math.max(m, t.createdAt || 0), 0);
    return { total, replies, top, last };
  }, [threads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((t) => {
      const tagOk = tagFilter === "all" ? true : t.tag === tagFilter;
      const qOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q) ||
        t.author.toLowerCase().includes(q) ||
        t.tag.toLowerCase().includes(q) ||
        (t.replies || []).some(
          (r) => r.content.toLowerCase().includes(q) || r.author.toLowerCase().includes(q)
        );

      return tagOk && qOk;
    });
  }, [threads, tagFilter, query]);

  const sorted = useMemo(() => {
    const data = [...filtered];

    if (sort === "latest") {
      data.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return data;
    }

    // top: votes desc, then newer
    data.sort((a, b) => {
      const dv = (b.votes || 0) - (a.votes || 0);
      if (dv !== 0) return dv;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return data;
  }, [filtered, sort]);

  const visibleCount = expanded ? 12 : 6;
  const visible = sorted.slice(0, visibleCount);

  const onPostThread = (data: { title: string; content: string; tag: DiscussionTag }) => {
    if (!user) return;
    const item: DiscussionThread = {
      id: crypto.randomUUID(),
      problemSlug,
      author: user.username,
      votes: 0,
      replies: [],
      createdAt: Date.now(),
      ...data,
    };
    setThreads((prev) => [item, ...prev]);

    toast({
      title: "Posted ✅",
      description: "Your discussion is live.",
    });
  };

  const onUpvote = (id: string) => {
    setThreads((prev) =>
      prev.map((x) => (x.id === id ? { ...x, votes: (x.votes || 0) + 1 } : x))
    );
  };

  const onReply = (id: string, content: string) => {
    setThreads((prev) =>
      prev.map((x) =>
        x.id === id
          ? {
              ...x,
              replies: [
                ...(x.replies || []),
                {
                  id: crypto.randomUUID(),
                  author: user?.username ?? "anon",
                  content,
                  createdAt: Date.now(),
                },
              ],
            }
          : x
      )
    );
  };

  const resetFilters = () => {
    setQuery("");
    setTagFilter("all");
    setSort("top");
  };

  return (
    <div className="space-y-3">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Discuss</h3>
            <Badge variant="secondary" className="text-[11px]">
              {stats.total} thread{stats.total === 1 ? "" : "s"}
            </Badge>
            <Badge variant="secondary" className="text-[11px] hidden sm:inline-flex">
              {stats.replies} repl{stats.replies === 1 ? "y" : "ies"}
            </Badge>
          </div>
          <div className="text-xs text-muted-foreground">
            {stats.last ? (
              <>
                last activity <span className="font-medium text-foreground">{formatRelative(stats.last)}</span>
                {" • "}
              </>
            ) : null}
            top score <span className="font-medium text-foreground">{stats.top}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => {
              setThreads(mockDiscussions.filter((d) => d.problemSlug === problemSlug));
              toast({ title: "Reset ✅", description: "Reverted to mock discussions." });
            }}
            title="Reset to mock data"
          >
            <RefreshCcw className="w-4 h-4" />
            Reset
          </Button>

          <Select value={sort} onValueChange={(v) => setSort(v as SortMode)}>
            <SelectTrigger className="w-[150px] h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Top
                </div>
              </SelectItem>
              <SelectItem value="latest">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Latest
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            <Filter className="w-3.5 h-3.5 mr-1" />
            Filters
          </Badge>

          {TAGS.map((t) => {
            const active = tagFilter === t.value;
            const Icon = t.icon;
            return (
              <Button
                key={t.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                className={cn("h-8 gap-2", active ? "gradient-primary text-white" : "")}
                onClick={() => setTagFilter(t.value)}
              >
                {Icon ? <Icon className="w-4 h-4" /> : null}
                {t.label}
              </Button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, content, authors, replies…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2 justify-end">
            {(query.trim() || tagFilter !== "all" || sort !== "top") && (
              <Button type="button" size="sm" variant="outline" className="h-9" onClick={resetFilters}>
                Reset
              </Button>
            )}

            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Composer */}
      {user ? (
        <DiscussionComposer onPost={onPostThread} />
      ) : (
        <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
          Login to post and reply in discussions.
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm text-muted-foreground text-center">
          No discussions found. Try changing filters or start a new thread.
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <ScrollArea className="max-h-[520px]">
            <div className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {visible.map((t, idx) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.18, delay: idx * 0.02 }}
                    className="bg-background/40"
                  >
                    <DiscussionThreadCard
                      thread={t}
                      onUpvote={() => onUpvote(t.id)}
                      onReply={(content) => onReply(t.id, content)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </ScrollArea>

          <div className="px-3 py-2 bg-muted/10 flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              Showing {Math.min(sorted.length, visibleCount)} of {sorted.length}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Show less" : "Show more"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
