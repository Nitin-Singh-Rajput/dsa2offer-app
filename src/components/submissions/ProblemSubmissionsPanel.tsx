// src/components/submissions/ProblemSubmissionsPanel.tsx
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
import { cn } from "@/lib/utils";
import { mockApi } from "@/mock/api";
import type { Submission } from "@/mock/types";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Filter,
  PencilLine,
  RefreshCcw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

type Props = {
  problemId: string;
  refreshKey?: number;
  onLoadInEditor?: (sub: Submission) => void;
};

type StatusFilter = "all" | "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Other";
type SortBy = "newest" | "oldest";

function formatRelativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const now = Date.now();
  const diff = Math.max(0, now - t);

  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;

  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;

  return new Date(iso).toLocaleDateString();
}

function formatFullTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function getStatusIcon(status: Submission["status"]) {
  switch (status) {
    case "Accepted":
      return <CheckCircle2 className="w-4 h-4 text-success" />;
    case "Wrong Answer":
      return <XCircle className="w-4 h-4 text-destructive" />;
    case "Time Limit Exceeded":
      return <Clock className="w-4 h-4 text-warning" />;
    default:
      return <AlertCircle className="w-4 h-4 text-destructive" />;
  }
}

function getStatusColor(status: Submission["status"]) {
  switch (status) {
    case "Accepted":
      return "text-success";
    case "Wrong Answer":
      return "text-destructive";
    case "Time Limit Exceeded":
      return "text-warning";
    default:
      return "text-destructive";
  }
}

function getStatusBadgeVariant(status: Submission["status"]) {
  if (status === "Accepted") return "default";
  if (status === "Wrong Answer") return "destructive";
  return "secondary";
}

function normalizeStatusFilter(s: Submission["status"]): StatusFilter {
  if (s === "Accepted") return "Accepted";
  if (s === "Wrong Answer") return "Wrong Answer";
  if (s === "Time Limit Exceeded") return "Time Limit Exceeded";
  return "Other";
}

function sortSubmissions(data: Submission[], sort: SortBy) {
  const arr = [...data];
  arr.sort((a, b) => {
    const ta = new Date(a.submittedAt).getTime() || 0;
    const tb = new Date(b.submittedAt).getTime() || 0;
    return sort === "newest" ? tb - ta : ta - tb;
  });
  return arr;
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

async function copyToClipboard(text: string) {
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
    if (!ok) throw new Error("copy failed");
    return true;
  } catch {
    return false;
  }
}

async function deleteSubmissionSafe(id: string) {
  try {
    if (typeof (mockApi as any).deleteSubmission === "function") {
      await (mockApi as any).deleteSubmission(id);
      return;
    }
  } catch {
    // fallback below
  }

  // local fallback
  try {
    const key = "dsa2_submissions_v1";
    const raw = localStorage.getItem(key);
    const all: Submission[] = raw ? JSON.parse(raw) : [];
    const keep = all.filter((s) => String((s as any).id) !== String(id));
    localStorage.setItem(key, JSON.stringify(keep));
  } catch {
    // ignore
  }
}

async function clearProblemSubmissionsSafe(problemId: string) {
  try {
    if (typeof (mockApi as any).deleteSubmissionsForProblem === "function") {
      await (mockApi as any).deleteSubmissionsForProblem(problemId);
      return;
    }
  } catch {
    // fallback below
  }

  try {
    const key = "dsa2_submissions_v1";
    const raw = localStorage.getItem(key);
    const all: Submission[] = raw ? JSON.parse(raw) : [];
    const keep = all.filter((s) => String((s as any).problemId || "") !== String(problemId));
    localStorage.setItem(key, JSON.stringify(keep));
  } catch {
    // ignore
  }
}

export default function ProblemSubmissionsPanel({ problemId, refreshKey, onLoadInEditor }: Props) {
  const navigate = useNavigate();

  const [rows, setRows] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ✅ UX: filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [langFilter, setLangFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortBy>("newest");

  // ✅ per-item copied states
  const [copiedId, setCopiedId] = useState<string | null>(null); // list peek copy
  const [drawerCopied, setDrawerCopied] = useState(false); // drawer copy

  // list expand
  const [expanded, setExpanded] = useState(false);

  // inline code peek
  const [peekId, setPeekId] = useState<string | null>(null);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((r) => String((r as any).id) === String(selectedId)) ?? null;
  }, [rows, selectedId]);

  const reload = async () => {
    if (!problemId) return;
    setLoading(true);
    try {
      const data = await mockApi.getSubmissionsForProblem(problemId);
      setRows(sortSubmissions(data, sortBy));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;

    if (!problemId) {
      setRows([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    mockApi
      .getSubmissionsForProblem(problemId)
      .then((data) => {
        if (!alive) return;
        setRows(sortSubmissions(data, sortBy));
      })
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problemId, refreshKey]);

  // keep sort stable when changed
  useEffect(() => {
    setRows((prev) => sortSubmissions(prev, sortBy));
  }, [sortBy]);

  const summary = useMemo(() => {
    const total = rows.length;
    const acc = rows.filter((r) => r.status === "Accepted").length;
    const last = rows[0] ?? null;

    const byStatus = rows.reduce<Record<string, number>>((m, r) => {
      const k = normalizeStatusFilter(r.status);
      m[k] = (m[k] || 0) + 1;
      return m;
    }, {});

    return { total, acc, last, byStatus };
  }, [rows]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) set.add(String(r.language || "").trim() || "Unknown");
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      const statusOk =
        statusFilter === "all"
          ? true
          : statusFilter === "Other"
            ? normalizeStatusFilter(r.status) === "Other"
            : r.status === statusFilter;

      const langOk = langFilter === "all" ? true : String(r.language) === langFilter;

      const qOk =
        !q ||
        String(r.status).toLowerCase().includes(q) ||
        String(r.language).toLowerCase().includes(q) ||
        String(r.runtime || "").toLowerCase().includes(q) ||
        String(r.memory || "").toLowerCase().includes(q) ||
        String(r.code || "").toLowerCase().includes(q);

      return statusOk && langOk && qOk;
    });
  }, [rows, query, statusFilter, langFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Submission[]>();
    for (const r of filtered) {
      const label = dayBucketLabel(r.submittedAt);
      const arr = map.get(label) ?? [];
      arr.push(r);
      map.set(label, arr);
    }

    const order = ["Today", "Yesterday", "This week", "Older"];
    return order
      .filter((k) => map.has(k))
      .map((k) => ({ label: k, items: map.get(k)! }));
  }, [filtered]);

  const openDrawer = (sub: Submission) => {
    setSelectedId((sub as any).id);
    setDrawerOpen(true);
    setDrawerCopied(false);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedId(null);
    setDrawerCopied(false);
  };

  const handleClearForThisProblem = async () => {
    const ok = window.confirm(
      "Clear submissions for this problem?\n\nThis will remove ONLY local saved submissions (mock/local history)."
    );
    if (!ok) return;

    await clearProblemSubmissionsSafe(problemId);

    setRows([]);
    setPeekId(null);
    closeDrawer();
  };

  const handleLoadInEditor = (sub: Submission) => {
    onLoadInEditor?.(sub);
  };

  const handlePeekCopy = async (sub: Submission) => {
    const ok = await copyToClipboard(sub.code || "");
    if (!ok) return;
    setCopiedId((sub as any).id);
    window.setTimeout(() => setCopiedId(null), 1200);
  };

  const handleDrawerCopy = async () => {
    const ok = await copyToClipboard(selected?.code || "");
    if (!ok) return;
    setDrawerCopied(true);
    window.setTimeout(() => setDrawerCopied(false), 1200);
  };

  const handleDeleteOne = async (sub: Submission) => {
    const ok = window.confirm("Delete this submission?\n\nThis cannot be undone.");
    if (!ok) return;

    const id = String((sub as any).id);

    // optimistic
    setRows((prev) => prev.filter((x) => String((x as any).id) !== id));
    if (peekId === id) setPeekId(null);

    await deleteSubmissionSafe(id);

    if (String(selectedId) === id) {
      closeDrawer();
    }
  };

  // ✅ show a reasonable number; let user expand
  const visibleCount = expanded ? 20 : 8;

  const limitedGrouped = useMemo(() => {
    let remaining = visibleCount;
    const out: Array<{ label: string; items: Submission[] }> = [];
    for (const g of grouped) {
      if (remaining <= 0) break;
      const take = g.items.slice(0, remaining);
      out.push({ label: g.label, items: take });
      remaining -= take.length;
    }
    return out;
  }, [grouped, visibleCount]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium">Submissions</div>
          <div className="text-xs text-muted-foreground">
            {loading ? "Loading…" : `${summary.total} total • ${summary.acc} accepted`}
            {summary.last && !loading ? (
              <span className="hidden sm:inline">
                {" "}
                • last {formatRelativeTime(summary.last.submittedAt)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => void reload()}
            title="Refresh"
          >
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </Button>

          {rows.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleClearForThisProblem}
              title="Clear local submissions for this problem (mock/local only)"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => navigate("/submissions")}
          >
            <ExternalLink className="w-4 h-4" />
            All
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-muted/10 p-3 space-y-3">
        {/* quick chips */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            <Filter className="w-3.5 h-3.5 mr-1" />
            Filters
          </Badge>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "all" ? "default" : "outline"}
            className={cn("h-8", statusFilter === "all" ? "gradient-primary text-white" : "")}
            onClick={() => setStatusFilter("all")}
          >
            All
            <span className="ml-2 text-[11px] opacity-80">({summary.total})</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Accepted" ? "default" : "outline"}
            className={cn("h-8", statusFilter === "Accepted" ? "gradient-primary text-white" : "")}
            onClick={() => setStatusFilter("Accepted")}
          >
            Accepted
            <span className="ml-2 text-[11px] opacity-80">
              ({summary.byStatus["Accepted"] || 0})
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Wrong Answer" ? "default" : "outline"}
            className={cn(
              "h-8",
              statusFilter === "Wrong Answer" ? "gradient-primary text-white" : ""
            )}
            onClick={() => setStatusFilter("Wrong Answer")}
          >
            Wrong
            <span className="ml-2 text-[11px] opacity-80">
              ({summary.byStatus["Wrong Answer"] || 0})
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Time Limit Exceeded" ? "default" : "outline"}
            className={cn(
              "h-8",
              statusFilter === "Time Limit Exceeded" ? "gradient-primary text-white" : ""
            )}
            onClick={() => setStatusFilter("Time Limit Exceeded")}
          >
            TLE
            <span className="ml-2 text-[11px] opacity-80">
              ({summary.byStatus["Time Limit Exceeded"] || 0})
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Other" ? "default" : "outline"}
            className={cn("h-8", statusFilter === "Other" ? "gradient-primary text-white" : "")}
            onClick={() => setStatusFilter("Other")}
          >
            Other
            <span className="ml-2 text-[11px] opacity-80">({summary.byStatus["Other"] || 0})</span>
          </Button>
        </div>

        {/* search + selects */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search status / language / runtime / memory / code…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select value={langFilter} onValueChange={setLangFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All languages</SelectItem>
                {languages.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {(query.trim() || statusFilter !== "all" || langFilter !== "all" || sortBy !== "newest") && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              Showing <span className="font-medium text-foreground">{filtered.length}</span>{" "}
              result{filtered.length === 1 ? "" : "s"}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
                setLangFilter("all");
                setSortBy("newest");
              }}
            >
              Reset filters
            </Button>
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
          Fetching submissions…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
          No submissions yet. Hit <span className="font-medium">Submit</span> to create one.
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
          No results match your filters.
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {limitedGrouped.map((g) => (
              <div key={g.label}>
                <div className="px-3 py-2 bg-muted/10 flex items-center justify-between">
                  <div className="text-xs font-semibold text-muted-foreground">{g.label}</div>
                  <div className="text-xs text-muted-foreground">{g.items.length} shown</div>
                </div>

                <div className="divide-y divide-border">
                  {g.items.map((s, idx) => {
                    const id = String((s as any).id);
                    const peekOpen = peekId === id;

                    return (
                      <div key={id} className="bg-background/40">
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.02 }}
                          className="w-full flex items-center justify-between gap-3 px-3 py-3 hover:bg-muted/20 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => openDrawer(s)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            {getStatusIcon(s.status)}

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                <span
                                  className={cn("text-sm font-medium truncate", getStatusColor(s.status))}
                                >
                                  {s.status}
                                </span>

                                <Badge variant="secondary" className="text-[11px]">
                                  {s.language}
                                </Badge>

                                <Badge variant={getStatusBadgeVariant(s.status)} className="text-[11px] sm:hidden">
                                  {formatRelativeTime(s.submittedAt)}
                                </Badge>

                                {s.runtime ? (
                                  <Badge variant="secondary" className="text-[11px] sm:hidden">
                                    {s.runtime}
                                  </Badge>
                                ) : null}

                                {s.memory ? (
                                  <Badge variant="secondary" className="text-[11px] sm:hidden">
                                    {s.memory}
                                  </Badge>
                                ) : null}
                              </div>

                              <div className="text-xs text-muted-foreground">
                                {formatRelativeTime(s.submittedAt)}
                                <span className="hidden sm:inline">
                                  {" "}
                                  • {s.runtime} • {s.memory}
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-xs text-muted-foreground hidden md:block">
                              {formatFullTime(s.submittedAt)}
                            </div>

                            {onLoadInEditor && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 px-2 gap-2 hidden sm:inline-flex"
                                onClick={() => handleLoadInEditor(s)}
                                title="Load this submission into editor"
                              >
                                <PencilLine className="w-4 h-4" />
                                Load
                              </Button>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              onClick={() => setPeekId((prev) => (prev === id ? null : id))}
                              aria-label="Toggle code preview"
                              title="Preview code"
                            >
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 transition-transform",
                                  peekOpen ? "rotate-180" : "rotate-0"
                                )}
                              />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              onClick={() => void handleDeleteOne(s)}
                              aria-label="Delete submission"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </motion.div>

                        <AnimatePresence initial={false}>
                          {peekOpen && (
                            <motion.div
                              key="peek"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: "easeInOut" }}
                              className="overflow-hidden border-t border-border bg-muted/10"
                            >
                              <div className="px-3 py-3 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-xs text-muted-foreground">Code Preview</div>

                                  <div className="flex items-center gap-2">
                                    {onLoadInEditor && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="gap-2 h-8"
                                        onClick={() => handleLoadInEditor(s)}
                                      >
                                        <PencilLine className="w-4 h-4" />
                                        Load in editor
                                      </Button>
                                    )}

                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="gap-2 h-8"
                                      onClick={() => void handlePeekCopy(s)}
                                      disabled={!s.code}
                                    >
                                      {copiedId === id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                      {copiedId === id ? "Copied" : "Copy"}
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="gap-2 h-8"
                                      onClick={() => void handleDeleteOne(s)}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      Delete
                                    </Button>
                                  </div>
                                </div>

                                <pre className="rounded-xl border border-border bg-background/40 p-3 overflow-x-auto text-xs leading-relaxed">
                                  <code>{s.code}</code>
                                </pre>

                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8"
                                    onClick={() => void reload()}
                                  >
                                    Refresh
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 gradient-primary text-white"
                                    onClick={() => openDrawer(s)}
                                  >
                                    Open details
                                  </Button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-3 py-2 bg-muted/10 flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              Showing {Math.min(filtered.length, visibleCount)} of {filtered.length}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? "Show less" : "Show more"}
              </Button>

              <Button
                type="button"
                size="sm"
                className="h-8 gradient-primary text-white"
                onClick={() => openDrawer(filtered[0])}
              >
                Open latest
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer */}
      <Drawer
        open={drawerOpen}
        onOpenChange={(v) => {
          setDrawerOpen(v);
          if (!v) {
            setSelectedId(null);
            setDrawerCopied(false);
          }
        }}
      >
        <DrawerContent className="max-h-[88vh]">
          <DrawerHeader>
            <DrawerTitle>Submission</DrawerTitle>

            {selected && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {getStatusIcon(selected.status)}
                <span className={cn("text-sm font-medium", getStatusColor(selected.status))}>
                  {selected.status}
                </span>
                <span className="text-xs text-muted-foreground">•</span>

                <Badge variant="secondary" className="text-[11px]">
                  {selected.language}
                </Badge>

                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground">{formatFullTime(selected.submittedAt)}</span>
              </div>
            )}
          </DrawerHeader>

          <Separator />

          <ScrollArea className="px-4 py-4">
            {!selected ? (
              <div className="text-sm text-muted-foreground">
                {loading ? "Loading submission…" : "Submission not found."}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-xs text-muted-foreground">Runtime</div>
                    <div className="text-sm font-medium">{selected.runtime ?? "—"}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-xs text-muted-foreground">Memory</div>
                    <div className="text-sm font-medium">{selected.memory ?? "—"}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-xs text-muted-foreground">Submitted</div>
                    <div className="text-sm font-medium">{formatRelativeTime(selected.submittedAt)}</div>
                  </div>
                </div>

                {/* Failed case (optional) */}
                {(selected as any)?.failedCase && selected.status !== "Accepted" && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-3">
                    <div className="text-sm font-medium text-destructive">Failed Testcase</div>

                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Input</div>
                      <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
                        <code className="font-mono whitespace-pre-wrap">
                          {(selected as any).failedCase.input}
                        </code>
                      </pre>
                    </div>

                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Expected</div>
                      <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
                        <code className="font-mono whitespace-pre-wrap">
                          {(selected as any).failedCase.expected}
                        </code>
                      </pre>
                    </div>

                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Your Output</div>
                      <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
                        <code className="font-mono whitespace-pre-wrap">
                          {(selected as any).failedCase.output}
                        </code>
                      </pre>
                    </div>
                  </div>
                )}

                {/* Drawer actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-muted-foreground">Code</div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => navigate(`/submissions/${encodeURIComponent(String((selected as any).id))}`)}
                      title="Open full submission page"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open full
                    </Button>

                    {onLoadInEditor && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => handleLoadInEditor(selected)}
                      >
                        <PencilLine className="w-4 h-4" />
                        Load in editor
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => void handleDrawerCopy()}
                      disabled={!selected.code}
                    >
                      {drawerCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {drawerCopied ? "Copied" : "Copy"}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => void handleDeleteOne(selected)}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </Button>
                  </div>
                </div>

                <pre className="rounded-xl border border-border bg-muted/20 p-3 overflow-x-auto text-xs leading-relaxed">
                  <code>{selected.code}</code>
                </pre>
              </div>
            )}
          </ScrollArea>

          <DrawerFooter>
            <div className="flex w-full gap-2">
              <Button variant="outline" className="flex-1" onClick={closeDrawer}>
                Close
              </Button>

              <Button
                className="flex-1 gradient-primary text-white"
                onClick={() => void handleDrawerCopy()}
                disabled={!selected?.code}
              >
                {drawerCopied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {drawerCopied ? "Copied" : "Copy Code"}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
