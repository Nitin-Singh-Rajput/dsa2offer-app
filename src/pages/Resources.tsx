// src/pages/Resources.tsx
// ✅ Resources v2 (curated cards + filters + bookmarks + local notes)
// - Uses mockApi.getResources() if exists, otherwise falls back to local seed
// - Bookmarks persist in localStorage: dsa2_resources_bookmarks_v1
// - Notes persist in localStorage: dsa2_resources_notes_v1
// - Clean UX: category chips, search, difficulty, type, “Saved” toggle
// - Each resource supports: open link, copy link, bookmark, quick note drawer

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
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import { motion } from "framer-motion";
import {
    Bookmark,
    BookmarkCheck,
    Check,
    Copy,
    ExternalLink,
    Filter,
    Flame,
    Layers,
    Link2,
    RefreshCcw,
    Search,
    Star,
    Tag,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type ResourceType = "Article" | "Video" | "Cheatsheet" | "Tool" | "Course";
type Difficulty = "Beginner" | "Intermediate" | "Advanced";

type Resource = {
  id: string;
  title: string;
  description: string;
  url: string;
  category: string; // e.g. Arrays, DP, Graphs, Interview, System Design
  type: ResourceType;
  difficulty: Difficulty;
  tags?: string[];
  featured?: boolean;
};

const BOOKMARKS_KEY = "dsa2_resources_bookmarks_v1";
const NOTES_KEY = "dsa2_resources_notes_v1";

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function safeCopy(text: string) {
  const payload = text || "";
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
}

const FALLBACK_RESOURCES: Resource[] = [
  {
    id: "res_arrays_1",
    title: "Two Pointers – patterns & pitfalls",
    description: "A practical breakdown of two-pointer thinking with edge-cases.",
    url: "https://example.com/two-pointers",
    category: "Arrays",
    type: "Article",
    difficulty: "Beginner",
    tags: ["two pointers", "arrays", "patterns"],
    featured: true,
  },
  {
    id: "res_bs_1",
    title: "Binary Search on Answer (BSOA)",
    description: "Turn monotonicity into solutions. Includes templates and examples.",
    url: "https://example.com/bsoa",
    category: "Binary Search",
    type: "Cheatsheet",
    difficulty: "Intermediate",
    tags: ["binary search", "templates"],
    featured: true,
  },
  {
    id: "res_dp_1",
    title: "DP: from recursion → memo → tabulation",
    description: "Learn DP transitions with a consistent thought process.",
    url: "https://example.com/dp-process",
    category: "DP",
    type: "Video",
    difficulty: "Intermediate",
    tags: ["dp", "memoization", "tabulation"],
  },
  {
    id: "res_graph_1",
    title: "Graphs: BFS/DFS + Topo + Dijkstra cheat notes",
    description: "One place for the common graph tools and when to use them.",
    url: "https://example.com/graph-cheats",
    category: "Graphs",
    type: "Cheatsheet",
    difficulty: "Intermediate",
    tags: ["graphs", "bfs", "dfs", "dijkstra", "topo"],
  },
  {
    id: "res_interview_1",
    title: "How to explain solutions in interviews",
    description: "Structure: clarify → approach → complexity → edge cases → walkthrough.",
    url: "https://example.com/interview-explain",
    category: "Interview",
    type: "Article",
    difficulty: "Beginner",
    tags: ["interview", "communication"],
    featured: true,
  },
  {
    id: "res_tools_1",
    title: "Complexity quick calculator",
    description: "Sanity-check loops and constraints quickly.",
    url: "https://example.com/complexity-tool",
    category: "Tools",
    type: "Tool",
    difficulty: "Beginner",
    tags: ["tools", "complexity"],
  },
];

export default function Resources() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Resource[]>([]);

  // filters
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [type, setType] = useState<ResourceType | "All">("All");
  const [difficulty, setDifficulty] = useState<Difficulty | "All">("All");
  const [onlySaved, setOnlySaved] = useState(false);

  // bookmarks + notes
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  // note drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // micro ui
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((r) => String(r.id) === String(selectedId)) ?? null;
  }, [rows, selectedId]);

  const load = async () => {
    setLoading(true);
    try {
      const bm = safeJsonParse<Record<string, boolean>>(localStorage.getItem(BOOKMARKS_KEY), {});
      const nt = safeJsonParse<Record<string, string>>(localStorage.getItem(NOTES_KEY), {});
      setBookmarks(bm);
      setNotes(nt);

      // try mockApi.getResources if present
      let data: Resource[] | null = null;
      try {
        if (typeof (mockApi as any).getResources === "function") {
          data = await (mockApi as any).getResources();
        }
      } catch {
        data = null;
      }

      setRows((data && Array.isArray(data) && data.length ? data : FALLBACK_RESOURCES) as Resource[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const r of rows) set.add(r.category || "Other");
    return Array.from(set).sort((a, b) => (a === "All" ? -1 : a.localeCompare(b)));
  }, [rows]);

  const featuredCount = useMemo(() => rows.filter((r) => !!r.featured).length, [rows]);

  const stats = useMemo(() => {
    const total = rows.length;
    const saved = Object.values(bookmarks).filter(Boolean).length;
    const withNotes = Object.entries(notes).filter(([, v]) => (v || "").trim().length > 0).length;
    return { total, saved, withNotes };
  }, [rows, bookmarks, notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      if (onlySaved && !bookmarks[String(r.id)]) return false;
      if (category !== "All" && String(r.category) !== String(category)) return false;
      if (type !== "All" && r.type !== type) return false;
      if (difficulty !== "All" && r.difficulty !== difficulty) return false;

      if (!q) return true;

      const hay = [
        r.title,
        r.description,
        r.category,
        r.type,
        r.difficulty,
        ...(r.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(q);
    });
  }, [rows, query, category, type, difficulty, onlySaved, bookmarks]);

  const grouped = useMemo(() => {
    // featured first bucket if any
    const featured = filtered.filter((r) => !!r.featured);
    const rest = filtered.filter((r) => !r.featured);

    return [
      ...(featured.length ? [{ label: `Featured (${featured.length})`, items: featured }] : []),
      { label: "All results", items: rest },
    ].filter((g) => g.items.length > 0);
  }, [filtered]);

  const toggleBookmark = (id: string) => {
    const key = String(id);
    const next = { ...bookmarks, [key]: !bookmarks[key] };
    setBookmarks(next);
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  };

  const openNotes = (id: string) => {
    setSelectedId(String(id));
    setNoteDraft(notes[String(id)] || "");
    setDrawerOpen(true);
  };

  const closeNotes = () => {
    setDrawerOpen(false);
    setSelectedId(null);
    setNoteDraft("");
  };

  const saveNote = () => {
    if (!selectedId) return;
    const key = String(selectedId);
    const val = noteDraft || "";
    const next = { ...notes, [key]: val };
    setNotes(next);
    localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    toast({ title: "Saved ✅", description: "Note saved locally." });
  };

  const clearNote = () => {
    if (!selectedId) return;
    const ok = window.confirm("Clear this note?");
    if (!ok) return;

    const key = String(selectedId);
    const next = { ...notes };
    delete next[key];
    setNotes(next);
    localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    setNoteDraft("");
    toast({ title: "Cleared", description: "Note removed." });
  };

  const handleCopyLink = async (r: Resource) => {
    const ok = await safeCopy(r.url);
    if (!ok) {
      toast({ title: "Copy failed", description: "Could not copy link.", variant: "destructive" });
      return;
    }
    setCopiedId(String(r.id));
    window.setTimeout(() => setCopiedId(null), 1000);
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
          <h1 className="text-2xl lg:text-3xl font-bold">Resources</h1>
          <p className="text-muted-foreground mt-1">
            Curated material to move faster — patterns, cheatsheets, interview prep, tools.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => void load()}>
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </Button>

          <Button
            variant={onlySaved ? "default" : "outline"}
            className={cn("gap-2", onlySaved ? "gradient-primary text-white" : "")}
            onClick={() => setOnlySaved((v) => !v)}
          >
            {onlySaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            Saved
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Total</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Featured</div>
          <div className="text-2xl font-bold">{featuredCount}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Saved</div>
          <div className="text-2xl font-bold">{stats.saved}</div>
        </div>
        <div className="glass-card p-4 md:col-span-3">
          <div className="text-sm text-muted-foreground">Notes</div>
          <div className="text-2xl font-bold">{stats.withNotes}</div>
          <div className="text-xs text-muted-foreground mt-1">
            tip: save key templates + edge cases in notes
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            <Filter className="w-3.5 h-3.5 mr-1" />
            Filters
          </Badge>

          <Select value={category} onValueChange={setCategory}>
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

          <Select value={type} onValueChange={(v) => setType(v as any)}>
            <SelectTrigger className="w-[190px] h-9">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All types</SelectItem>
              <SelectItem value="Article">Article</SelectItem>
              <SelectItem value="Video">Video</SelectItem>
              <SelectItem value="Cheatsheet">Cheatsheet</SelectItem>
              <SelectItem value="Tool">Tool</SelectItem>
              <SelectItem value="Course">Course</SelectItem>
            </SelectContent>
          </Select>

          <Select value={difficulty} onValueChange={(v) => setDifficulty(v as any)}>
            <SelectTrigger className="w-[220px] h-9">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All levels</SelectItem>
              <SelectItem value="Beginner">Beginner</SelectItem>
              <SelectItem value="Intermediate">Intermediate</SelectItem>
              <SelectItem value="Advanced">Advanced</SelectItem>
            </SelectContent>
          </Select>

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
                setCategory("All");
                setType("All");
                setDifficulty("All");
                setOnlySaved(false);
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
              placeholder="Search title / tags / category / difficulty…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
            <Badge variant="secondary" className="text-[11px] h-9 inline-flex items-center px-3">
              <Star className="w-3.5 h-3.5 mr-1" />
              Save the best for revision
            </Badge>
          </div>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass-card p-4 text-sm text-muted-foreground">
          No resources match your filters.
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
                    {g.items.map((r, idx) => {
                      const saved = !!bookmarks[String(r.id)];
                      const hasNote = (notes[String(r.id)] || "").trim().length > 0;
                      const copied = copiedId === String(r.id);

                      return (
                        <motion.div
                          key={r.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18, delay: idx * 0.01 }}
                          className="px-4 py-3 bg-background/40 hover:bg-muted/20 transition-colors flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="text-sm font-semibold truncate">{r.title}</div>

                              {r.featured && (
                                <Badge className="text-[11px] gradient-primary text-white">
                                  <Flame className="w-3.5 h-3.5 mr-1" />
                                  Featured
                                </Badge>
                              )}

                              <Badge variant="secondary" className="text-[11px]">
                                <Tag className="w-3.5 h-3.5 mr-1" />
                                {r.category}
                              </Badge>

                              <Badge variant="secondary" className="text-[11px]">
                                <Layers className="w-3.5 h-3.5 mr-1" />
                                {r.type}
                              </Badge>

                              <Badge variant="secondary" className="text-[11px]">
                                {r.difficulty}
                              </Badge>

                              {hasNote && (
                                <Badge variant="secondary" className="text-[11px]">
                                  Note
                                </Badge>
                              )}
                            </div>

                            <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {r.description}
                            </div>

                            {!!r.tags?.length && (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {r.tags.slice(0, 6).map((t) => (
                                  <Badge key={t} variant="secondary" className="text-[11px]">
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className={cn("h-8 px-2", saved ? "border-primary/40" : "")}
                              onClick={() => toggleBookmark(r.id)}
                              title="Bookmark (local)"
                            >
                              {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-2"
                              onClick={() => void handleCopyLink(r)}
                              title="Copy link"
                            >
                              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              {copied ? "Copied" : "Copy"}
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-2"
                              onClick={() => openNotes(r.id)}
                              title="Add note"
                            >
                              <Link2 className="w-4 h-4" />
                              Note
                            </Button>

                            <Button
                              size="sm"
                              className="h-8 gradient-primary text-white gap-2"
                              onClick={() => window.open(r.url, "_blank", "noopener,noreferrer")}
                            >
                              <ExternalLink className="w-4 h-4" />
                              Open
                            </Button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Notes Drawer */}
      <Drawer open={drawerOpen} onOpenChange={(v) => (v ? setDrawerOpen(true) : closeNotes())}>
        <DrawerContent className="max-h-[88vh]">
          <DrawerHeader>
            <DrawerTitle>Resource note</DrawerTitle>
            {selected && (
              <div className="mt-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{selected.title}</span>{" "}
                <span className="opacity-70">•</span> {selected.category} <span className="opacity-70">•</span>{" "}
                {selected.type}
              </div>
            )}
          </DrawerHeader>

          <Separator />

          <ScrollArea className="px-4 py-4">
            {!selected ? (
              <div className="text-sm text-muted-foreground">Resource not found.</div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-2">
                  <div className="text-xs text-muted-foreground">Write key takeaways</div>
                  <Textarea
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value.slice(0, 1800))}
                    placeholder={
                      "Examples:\n- Template\n- Edge cases\n- Complexity\n- When to use / not use\n\n(Stored locally in your browser)"
                    }
                    className="min-h-[260px] resize-none"
                  />
                  <div className="text-[11px] text-muted-foreground">
                    {Math.max(0, 1800 - noteDraft.length)} characters left
                  </div>
                </div>

                {selected && (
                  <div className="rounded-xl border border-border bg-muted/10 p-4">
                    <div className="text-xs text-muted-foreground">Quick actions</div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => void handleCopyLink(selected)}
                      >
                        <Copy className="w-4 h-4" />
                        Copy link
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => toggleBookmark(selected.id)}
                      >
                        {bookmarks[String(selected.id)] ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                        {bookmarks[String(selected.id)] ? "Saved" : "Save"}
                      </Button>

                      <Button
                        size="sm"
                        className="gap-2 gradient-primary text-white"
                        onClick={() => window.open(selected.url, "_blank", "noopener,noreferrer")}
                      >
                        <ExternalLink className="w-4 h-4" />
                        Open
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          <DrawerFooter>
            <div className="flex w-full gap-2">
              <Button variant="outline" className="flex-1" onClick={closeNotes}>
                Close
              </Button>

              <Button variant="outline" className="flex-1" onClick={clearNote} disabled={!selectedId}>
                Clear
              </Button>

              <Button className="flex-1 gradient-primary text-white" onClick={saveNote} disabled={!selectedId}>
                Save note
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </motion.div>
  );
}
