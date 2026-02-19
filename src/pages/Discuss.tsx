// src/pages/Discuss.tsx
// ✅ Discuss v2 (Posts + Comments thread + Markdown + Deep-link route /discuss/:id)
// - Seed posts: mockApi.getDiscussPosts(category?)  (read-only seed)
// - Local persistence (create/upvote/delete posts): localStorage dsa2_discuss_posts_v1
// - Local persistence (comments + replies): localStorage dsa2_discuss_comments_v1
// - Deep link: /discuss/:id opens drawer, close goes back to /discuss
// - Markdown rendering: ReactMarkdown + remarkGfm for post + comments
// - Thread: 1-level nesting (reply) with expand/collapse

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import type { DiscussPost } from "@/mock/types";
import { AnimatePresence, motion } from "framer-motion";
import {
    ArrowUp,
    Calendar,
    Check,
    ChevronDown,
    MessageSquare,
    PenLine,
    RefreshCcw,
    Reply,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useNavigate, useParams } from "react-router-dom";
import remarkGfm from "remark-gfm";

type SortBy = "newest" | "top";
type Category = "All" | DiscussPost["category"];

type DiscussComment = {
  id: string;
  postId: string;
  parentId?: string | null;
  author: string;
  content: string;
  createdAt: string; // ISO date-only or full ISO
};

const POSTS_KEY = "dsa2_discuss_posts_v1";
const COMMENTS_KEY = "dsa2_discuss_comments_v1";

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }
}

function toIsoDateOnly(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatFullTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function startOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function dayBucketLabel(iso: string) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "Older";

  const today = startOfDay(Date.now());
  const thatDay = startOfDay(t);
  const diffDays = Math.floor((today - thatDay) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 7) return "This week";
  return "Older";
}

function loadLocalPosts(): DiscussPost[] {
  return safeJsonParse<DiscussPost[]>(localStorage.getItem(POSTS_KEY), []);
}
function saveLocalPosts(rows: DiscussPost[]) {
  localStorage.setItem(POSTS_KEY, JSON.stringify(rows));
}

function loadLocalComments(): DiscussComment[] {
  return safeJsonParse<DiscussComment[]>(localStorage.getItem(COMMENTS_KEY), []);
}
function saveLocalComments(rows: DiscussComment[]) {
  localStorage.setItem(COMMENTS_KEY, JSON.stringify(rows));
}

function mergeSeedWithLocal(seed: DiscussPost[], local: DiscussPost[]) {
  const map = new Map<string, DiscussPost>();
  for (const p of seed) map.set(String(p.id), p);
  for (const p of local) map.set(String(p.id), p);
  return Array.from(map.values());
}

function normalizeIso(iso: string) {
  // keep as-is; but if it's date-only, convert to full ISO for stable ordering
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return `${iso}T00:00:00.000Z`;
  return iso;
}

const mdComponents = {
  pre: ({ children, ...props }: any) => (
    <pre
      {...props}
      className="bg-muted/40 border border-border rounded-xl p-3 overflow-x-auto text-xs leading-relaxed"
    >
      {children}
    </pre>
  ),
  code: ({ children, ...props }: any) => (
    <code {...props} className="font-mono text-xs bg-muted/40 px-1 py-0.5 rounded">
      {children}
    </code>
  ),
  blockquote: ({ children, ...props }: any) => (
    <blockquote
      {...props}
      className="border-l-4 border-primary/40 pl-4 italic text-muted-foreground"
    >
      {children}
    </blockquote>
  ),
  ul: ({ children, ...props }: any) => (
    <ul {...props} className="list-disc pl-6 space-y-1">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: any) => (
    <ol {...props} className="list-decimal pl-6 space-y-1">
      {children}
    </ol>
  ),
};

export default function Discuss() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<DiscussPost[]>([]);
  const [comments, setComments] = useState<DiscussComment[]>([]);

  // filters
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("top");

  // detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // create drawer
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [createCategory, setCreateCategory] = useState<DiscussPost["category"]>("General");

  // comment composer
  const [commentDraft, setCommentDraft] = useState("");
  const [replyTo, setReplyTo] = useState<DiscussComment | null>(null);

  // ui micro states
  const [justUpvotedId, setJustUpvotedId] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});

  const categories: Category[] = useMemo(
    () => ["All", "General", "DSA Help", "Interview Experiences", "Mock Tests"],
    []
  );

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((r) => String(r.id) === String(selectedId)) ?? null;
  }, [rows, selectedId]);

  const commentCountForPost = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of comments) {
      map.set(c.postId, (map.get(c.postId) || 0) + 1);
    }
    return map;
  }, [comments]);

  const refresh = async () => {
    setLoading(true);
    try {
      const seedAll = await mockApi.getDiscussPosts(undefined);
      const localPosts = loadLocalPosts();
      const merged = mergeSeedWithLocal(seedAll, localPosts);

      const localComments = loadLocalComments();

      setRows(merged);
      setComments(localComments);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const seedAll = await mockApi.getDiscussPosts(undefined);
        const localPosts = loadLocalPosts();
        const merged = mergeSeedWithLocal(seedAll, localPosts);
        const localComments = loadLocalComments();

        if (!alive) return;
        setRows(merged);
        setComments(localComments);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // category changes: just refresh seed/local merge (fast)
  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // deep-link open drawer
  useEffect(() => {
    if (!id) return;
    setDrawerOpen(true);
    setSelectedId(id);
    setReplyTo(null);
    setCommentDraft("");
  }, [id]);

  const stats = useMemo(() => {
    const total = rows.length;
    const upvotes = rows.reduce((s, r) => s + (Number(r.upvotes) || 0), 0);
    const commentsTotal = comments.length;
    const top = rows.reduce(
      (best, r) => ((r.upvotes ?? 0) > (best?.upvotes ?? -1) ? r : best),
      null as DiscussPost | null
    );
    return { total, upvotes, commentsTotal, top };
  }, [rows, comments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    let list = rows;

    if (category !== "All") {
      list = list.filter((r) => r.category === category);
    }

    if (q) {
      list = list.filter((r) => {
        return (
          String(r.title || "").toLowerCase().includes(q) ||
          String(r.content || "").toLowerCase().includes(q) ||
          String(r.author || "").toLowerCase().includes(q) ||
          String(r.category || "").toLowerCase().includes(q)
        );
      });
    }

    const sorted = [...list].sort((a, b) => {
      const ta = new Date(normalizeIso(a.createdAt)).getTime() || 0;
      const tb = new Date(normalizeIso(b.createdAt)).getTime() || 0;

      if (sortBy === "newest") return tb - ta;

      const va = Number(a.upvotes) || 0;
      const vb = Number(b.upvotes) || 0;
      if (vb !== va) return vb - va;
      return tb - ta;
    });

    return sorted;
  }, [rows, category, query, sortBy]);

  const grouped = useMemo(() => {
    const map = new Map<string, DiscussPost[]>();
    for (const r of filtered) {
      const label = dayBucketLabel(r.createdAt);
      const arr = map.get(label) ?? [];
      arr.push(r);
      map.set(label, arr);
    }

    const order = ["Today", "Yesterday", "This week", "Older"];
    return order
      .filter((k) => map.has(k))
      .map((k) => ({ label: k, items: map.get(k)! }));
  }, [filtered]);

  const persistPosts = (next: DiscussPost[]) => {
    setRows(next);
    saveLocalPosts(next);
  };

  const persistComments = (next: DiscussComment[]) => {
    setComments(next);
    saveLocalComments(next);
  };

  const openDetails = (post: DiscussPost) => {
    setSelectedId(post.id);
    setDrawerOpen(true);
    setReplyTo(null);
    setCommentDraft("");
    navigate(`/discuss/${encodeURIComponent(String(post.id))}`);
  };

  const closeDetails = () => {
    setDrawerOpen(false);
    setSelectedId(null);
    setReplyTo(null);
    setCommentDraft("");
    navigate("/discuss");
  };

  const handleUpvote = (postId: string) => {
    const next = rows.map((r) =>
      String(r.id) === String(postId) ? { ...r, upvotes: (Number(r.upvotes) || 0) + 1 } : r
    );
    persistPosts(next);

    setJustUpvotedId(postId);
    window.setTimeout(() => setJustUpvotedId(null), 900);
  };

  const handleDeletePost = (postId: string) => {
    const ok = window.confirm("Delete this post? This removes it from your local mock data.");
    if (!ok) return;

    const nextPosts = rows.filter((r) => String(r.id) !== String(postId));
    persistPosts(nextPosts);

    const nextComments = comments.filter((c) => String(c.postId) !== String(postId));
    persistComments(nextComments);

    toast({ title: "Deleted", description: "Post removed from local discuss data." });

    if (String(selectedId) === String(postId)) closeDetails();
  };

  const handleCreate = () => {
    const t = title.trim();
    const c = content.trim();

    if (t.length < 6) {
      toast({
        title: "Title too short",
        description: "Use at least 6 characters.",
        variant: "destructive",
      });
      return;
    }
    if (c.length < 20) {
      toast({
        title: "Content too short",
        description: "Use at least 20 characters.",
        variant: "destructive",
      });
      return;
    }

    const newPost: DiscussPost = {
      id: makeId(),
      title: t,
      content: c,
      category: createCategory,
      author: user?.username || "anon",
      upvotes: 0,
      comments: 0, // UI uses comments storage for live count; keep field for compatibility
      createdAt: toIsoDateOnly(new Date()),
    };

    const next = [newPost, ...rows];
    persistPosts(next);

    setCreateOpen(false);
    setTitle("");
    setContent("");
    setCreateCategory("General");

    toast({ title: "Posted ✅", description: "Your discussion is live (mock/local)." });
  };

  const commentsForSelected = useMemo(() => {
    if (!selected) return [];
    const pid = String(selected.id);
    return comments
      .filter((c) => String(c.postId) === pid)
      .sort((a, b) => {
        const ta = new Date(normalizeIso(a.createdAt)).getTime() || 0;
        const tb = new Date(normalizeIso(b.createdAt)).getTime() || 0;
        return ta - tb; // oldest first
      });
  }, [comments, selected]);

  const rootComments = useMemo(
    () => commentsForSelected.filter((c) => !c.parentId),
    [commentsForSelected]
  );

  const repliesByParent = useMemo(() => {
    const map = new Map<string, DiscussComment[]>();
    for (const c of commentsForSelected) {
      if (!c.parentId) continue;
      const arr = map.get(c.parentId) ?? [];
      arr.push(c);
      map.set(c.parentId, arr);
    }
    return map;
  }, [commentsForSelected]);

  const handleAddComment = () => {
    if (!selected) return;

    const txt = commentDraft.trim();
    if (txt.length < 2) {
      toast({ title: "Comment too short", description: "Write something.", variant: "destructive" });
      return;
    }

    const now = new Date();
    const newC: DiscussComment = {
      id: makeId(),
      postId: String(selected.id),
      parentId: replyTo?.id ?? null,
      author: user?.username || "anon",
      content: txt,
      createdAt: now.toISOString(),
    };

    persistComments([...comments, newC]);

    // auto expand replies if replying
    if (replyTo) {
      setExpandedReplies((prev) => ({ ...prev, [replyTo.id]: true }));
    }

    setCommentDraft("");
    setReplyTo(null);

    toast({ title: "Comment added ✅" });
  };

  const handleDeleteComment = (commentId: string) => {
    const ok = window.confirm("Delete this comment? (mock/local)");
    if (!ok) return;

    // delete comment + its replies
    const toDelete = new Set<string>();
    toDelete.add(commentId);
    for (const c of comments) {
      if (String(c.parentId) === String(commentId)) toDelete.add(c.id);
    }

    const next = comments.filter((c) => !toDelete.has(String(c.id)));
    persistComments(next);

    toast({ title: "Deleted", description: "Comment removed (mock/local)." });
  };

  const toggleReplies = (parentId: string) => {
    setExpandedReplies((prev) => ({ ...prev, [parentId]: !prev[parentId] }));
  };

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
          <h1 className="text-2xl lg:text-3xl font-bold">Discuss</h1>
          <p className="text-muted-foreground mt-1">
            Ask, share approaches, post interview experiences — and learn together.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => void refresh()}>
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </Button>

          <Button className="gradient-primary text-white gap-2" onClick={() => setCreateOpen(true)}>
            <PenLine className="w-4 h-4" />
            New post
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Posts</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Upvotes</div>
          <div className="text-2xl font-bold">{stats.upvotes}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Comments</div>
          <div className="text-2xl font-bold">{stats.commentsTotal}</div>
        </div>
        <div className="glass-card p-4 md:col-span-3">
          <div className="text-sm text-muted-foreground">Top post</div>
          <div className="text-sm font-semibold mt-1 truncate">{stats.top ? stats.top.title : "—"}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {stats.top ? `${stats.top.upvotes} upvotes • ${stats.top.category}` : "No posts yet"}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            Filters
          </Badge>

          <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
            <SelectTrigger className="w-[220px] h-9">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top">Top (upvotes)</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title / content / author / category…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setSortBy("top");
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass-card p-4 text-sm text-muted-foreground">
          No posts match your filters. Try another category or search.
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <ScrollArea className="max-h-[72vh]">
            <div className="divide-y divide-border">
              {grouped.map((g) => (
                <div key={g.label}>
                  <div className="px-4 py-2 bg-muted/10 flex items-center justify-between">
                    <div className="text-xs font-semibold text-muted-foreground">{g.label}</div>
                    <div className="text-xs text-muted-foreground">{g.items.length} shown</div>
                  </div>

                  <div className="divide-y divide-border">
                    {g.items.map((p, idx) => {
                      const just = justUpvotedId === p.id;
                      const count = commentCountForPost.get(String(p.id)) || 0;

                      return (
                        <div key={p.id} className="bg-background/40">
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18, delay: idx * 0.01 }}
                            className="px-4 py-3 hover:bg-muted/20 transition-colors flex items-start justify-between gap-3"
                          >
                            <button type="button" onClick={() => openDetails(p)} className="min-w-0 text-left flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold truncate">{p.title}</span>
                                <Badge variant="secondary" className="text-[11px]">
                                  {p.category}
                                </Badge>
                              </div>

                              <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {p.content}
                              </div>

                              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                                <span className="font-medium text-foreground/90">@{p.author}</span>
                                <span className="opacity-60">•</span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {p.createdAt}
                                </span>
                                <span className="opacity-60">•</span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  {count}
                                </span>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={cn("h-8 gap-2", just ? "border-primary/40" : "")}
                                onClick={() => handleUpvote(p.id)}
                                title="Upvote (mock/local)"
                              >
                                {just ? <Check className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
                                {p.upvotes}
                              </Button>

                              <Button type="button" variant="outline" size="sm" className="h-8" onClick={() => openDetails(p)}>
                                Open
                              </Button>
                            </div>
                          </motion.div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Detail Drawer (Post + Markdown + Threaded comments) */}
      <Drawer
        open={drawerOpen}
        onOpenChange={(v) => {
          setDrawerOpen(v);
          if (!v) closeDetails();
        }}
      >
        <DrawerContent className="max-h-[88vh]">
          <DrawerHeader>
            <DrawerTitle>Post</DrawerTitle>

            {selected && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-[11px]">
                  {selected.category}
                </Badge>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground">@{selected.author}</span>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground" title={formatFullTime(selected.createdAt)}>
                  {selected.createdAt}
                </span>
              </div>
            )}
          </DrawerHeader>

          <Separator />

          <ScrollArea className="px-4 py-4">
            {!selected ? (
              <div className="text-sm text-muted-foreground">Post not found.</div>
            ) : (
              <div className="space-y-4">
                {/* Post body */}
                <div className="rounded-xl border border-border bg-muted/10 p-4">
                  <div className="text-lg font-semibold leading-snug">{selected.title}</div>

                  <div className="mt-3 prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents as any}>
                      {selected.content}
                    </ReactMarkdown>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => handleUpvote(selected.id)}
                      >
                        <ArrowUp className="w-4 h-4" />
                        Upvote ({selected.upvotes})
                      </Button>

                      <Badge variant="secondary" className="text-[11px]">
                        <MessageSquare className="w-3.5 h-3.5 mr-1" />
                        {commentsForSelected.length} comments
                      </Badge>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => handleDeletePost(selected.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete post
                    </Button>
                  </div>
                </div>

                {/* Comments */}
                <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold">Comments</div>
                    <div className="text-xs text-muted-foreground">
                      {commentsForSelected.length} total
                    </div>
                  </div>

                  {rootComments.length === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      No comments yet. Be the first to comment.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {rootComments.map((c) => {
                        const replies = repliesByParent.get(c.id) ?? [];
                        const expanded = !!expandedReplies[c.id];

                        return (
                          <div key={c.id} className="rounded-xl border border-border bg-background/40 overflow-hidden">
                            <div className="p-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-medium text-foreground/90">@{c.author}</span>
                                    <span className="text-xs text-muted-foreground">•</span>
                                    <span className="text-xs text-muted-foreground" title={formatFullTime(c.createdAt)}>
                                      {formatFullTime(c.createdAt)}
                                    </span>
                                  </div>

                                  <div className="mt-2 prose prose-sm dark:prose-invert max-w-none">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents as any}>
                                      {c.content}
                                    </ReactMarkdown>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-2"
                                    onClick={() => {
                                      setReplyTo(c);
                                      setCommentDraft("");
                                    }}
                                  >
                                    <Reply className="w-4 h-4" />
                                    Reply
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8"
                                    onClick={() => handleDeleteComment(c.id)}
                                    title="Delete (mock/local)"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              {replies.length > 0 && (
                                <div className="mt-3">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-2"
                                    onClick={() => toggleReplies(c.id)}
                                  >
                                    <ChevronDown className={cn("w-4 h-4 transition-transform", expanded ? "rotate-180" : "rotate-0")} />
                                    {expanded ? "Hide" : "Show"} replies ({replies.length})
                                  </Button>
                                </div>
                              )}
                            </div>

                            <AnimatePresence initial={false}>
                              {replies.length > 0 && expanded && (
                                <motion.div
                                  key="replies"
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.18, ease: "easeInOut" }}
                                  className="overflow-hidden border-t border-border bg-muted/10"
                                >
                                  <div className="p-3 space-y-3">
                                    {replies.map((r) => (
                                      <div key={r.id} className="rounded-xl border border-border bg-background/40 p-3">
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="text-xs font-medium text-foreground/90">@{r.author}</span>
                                              <span className="text-xs text-muted-foreground">•</span>
                                              <span className="text-xs text-muted-foreground" title={formatFullTime(r.createdAt)}>
                                                {formatFullTime(r.createdAt)}
                                              </span>
                                            </div>

                                            <div className="mt-2 prose prose-sm dark:prose-invert max-w-none">
                                              <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents as any}>
                                                {r.content}
                                              </ReactMarkdown>
                                            </div>
                                          </div>

                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 shrink-0"
                                            onClick={() => handleDeleteComment(r.id)}
                                            title="Delete (mock/local)"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Composer */}
                <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold">
                      {replyTo ? (
                        <span className="inline-flex items-center gap-2">
                          Replying to <span className="text-primary">@{replyTo.author}</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2"
                            onClick={() => setReplyTo(null)}
                            title="Cancel reply"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </span>
                      ) : (
                        "Add a comment"
                      )}
                    </div>

                    <Badge variant="secondary" className="text-[11px]">
                      Markdown supported
                    </Badge>
                  </div>

                  <Textarea
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder={
                      replyTo
                        ? "Write your reply… (markdown supported)"
                        : "Write a comment… (markdown supported)"
                    }
                    className="min-h-[140px] resize-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-muted-foreground">
                      Tip: use code blocks with triple backticks.
                    </div>

                    <Button className="gradient-primary text-white gap-2" onClick={handleAddComment}>
                      <MessageSquare className="w-4 h-4" />
                      Post
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>

          <DrawerFooter>
            <div className="flex w-full gap-2">
              <Button variant="outline" className="flex-1" onClick={closeDetails}>
                Close
              </Button>

              {selected && (
                <Button
                  className="flex-1 gradient-primary text-white gap-2"
                  onClick={() => {
                    setReplyTo(null);
                    setCommentDraft("");
                  }}
                >
                  <PenLine className="w-4 h-4" />
                  New comment
                </Button>
              )}
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Create Drawer */}
      <Drawer open={createOpen} onOpenChange={setCreateOpen}>
        <DrawerContent className="max-h-[88vh]">
          <DrawerHeader>
            <DrawerTitle>New post</DrawerTitle>
          </DrawerHeader>

          <Separator />

          <ScrollArea className="px-4 py-4">
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <div className="md:col-span-8">
                    <div className="text-xs text-muted-foreground mb-1">Title</div>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value.slice(0, 90))}
                      placeholder="e.g. How to think about Two Pointers for Rain Water?"
                    />
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {Math.max(0, 90 - title.length)} characters left
                    </div>
                  </div>

                  <div className="md:col-span-4">
                    <div className="text-xs text-muted-foreground mb-1">Category</div>
                    <Select value={createCategory} onValueChange={(v) => setCreateCategory(v as any)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="General">General</SelectItem>
                        <SelectItem value="DSA Help">DSA Help</SelectItem>
                        <SelectItem value="Interview Experiences">Interview Experiences</SelectItem>
                        <SelectItem value="Mock Tests">Mock Tests</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground mb-1">Content (Markdown)</div>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value.slice(0, 2200))}
                    placeholder={
                      "Write your post… (markdown supported)\n\nExample:\n- what you tried\n- what is confusing\n- edge cases\n\n```js\n// code here\n```"
                    }
                    className="min-h-[260px] resize-none"
                  />
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {Math.max(0, 2200 - content.length)} characters left
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Note: this is mock/local discuss. Your post is saved in browser storage.
                </div>
              </div>
            </div>
          </ScrollArea>

          <DrawerFooter>
            <div className="flex w-full gap-2">
              <Button
                variant="outline"
                className="flex-1 gap-2"
                onClick={() => setCreateOpen(false)}
              >
                <X className="w-4 h-4" />
                Cancel
              </Button>

              <Button className="flex-1 gradient-primary text-white gap-2" onClick={handleCreate}>
                <PenLine className="w-4 h-4" />
                Post
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </motion.div>
  );
}
