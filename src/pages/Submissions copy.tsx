// src/pages/Submissions.tsx
// ✅ Modern submissions UX (grouped list + filters + inline preview + details drawer)
// ✅ Keeps deep-link route: /submissions/:id (auto open drawer)
// ✅ Opening a submission updates URL, closing returns to /submissions
// ✅ Keeps delete one / clear all / clear problem submissions
// Uses mockApi.getSubmissions / deleteSubmission / deleteAllSubmissions / deleteSubmissionsForProblem

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  MoreVertical,
  RefreshCcw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

type SortBy = "newest" | "oldest";
type StatusFilter = "all" | "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Other";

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

function normalizeStatusFilter(s: Submission["status"]): StatusFilter {
  if (s === "Accepted") return "Accepted";
  if (s === "Wrong Answer") return "Wrong Answer";
  if (s === "Time Limit Exceeded") return "Time Limit Exceeded";
  return "Other";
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

export default function Submissions() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [rows, setRows] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [langFilter, setLangFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortBy>("newest");

  const [expanded, setExpanded] = useState(false);

  // drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerCopied, setDrawerCopied] = useState(false);

  // inline preview
  const [peekId, setPeekId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((r) => String(r.id) === String(selectedId)) ?? null;
  }, [rows, selectedId]);

  const refresh = async () => {
    const data = await mockApi.getSubmissions();
    setRows(data);
  };

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const data = await mockApi.getSubmissions();
        if (!alive) return;
        setRows(data);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // ✅ deep-link open drawer
  useEffect(() => {
    if (!id) return;
    setDrawerOpen(true);
    setSelectedId(id);
    setDrawerCopied(false);
  }, [id]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) set.add(String(r.language || "").trim() || "Unknown");
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const stats = useMemo(() => {
    const total = rows.length;
    const accepted = rows.filter((s) => s.status === "Accepted").length;
    const wrong = rows.filter((s) => s.status === "Wrong Answer").length;
    const tle = rows.filter((s) => s.status === "Time Limit Exceeded").length;
    const rate = total > 0 ? Math.round((accepted / total) * 100) : 0;
    const last = rows[0]?.submittedAt ? formatRelativeTime(rows[0].submittedAt) : "—";
    return { total, accepted, wrong, tle, rate, last };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const out = rows.filter((r) => {
      const statusOk =
        statusFilter === "all"
          ? true
          : statusFilter === "Other"
            ? normalizeStatusFilter(r.status) === "Other"
            : r.status === statusFilter;

      const langOk = langFilter === "all" ? true : String(r.language) === langFilter;

      const qOk =
        !q ||
        String(r.problemTitle || "").toLowerCase().includes(q) ||
        String(r.problemId || "").toLowerCase().includes(q) ||
        String(r.status || "").toLowerCase().includes(q) ||
        String(r.language || "").toLowerCase().includes(q);

      return statusOk && langOk && qOk;
    });

    out.sort((a, b) => {
      const ta = new Date(a.submittedAt).getTime() || 0;
      const tb = new Date(b.submittedAt).getTime() || 0;
      return sortBy === "newest" ? tb - ta : ta - tb;
    });

    return out;
  }, [rows, query, statusFilter, langFilter, sortBy]);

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

  const visibleCount = expanded ? 24 : 10;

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

  const openDrawer = (sub: Submission) => {
    setSelectedId(sub.id);
    setDrawerOpen(true);
    setDrawerCopied(false);
    navigate(`/submissions/${encodeURIComponent(String(sub.id))}`);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedId(null);
    setDrawerCopied(false);
    navigate("/submissions");
  };

  const confirmOr = (msg: string) => window.confirm(msg);

  const handleDeleteOne = async (deleteId: string) => {
    if (!confirmOr("Delete this submission? This cannot be undone.")) return;
    await mockApi.deleteSubmission(deleteId);

    if (String(selectedId) === String(deleteId)) {
      closeDrawer();
    } else {
      setDrawerCopied(false);
    }

    await refresh();
  };

  const handleClearAll = async () => {
    if (!confirmOr("Clear ALL submissions? This cannot be undone.")) return;
    await mockApi.deleteAllSubmissions();
    closeDrawer();
    await refresh();
  };

  const handleClearProblem = async (problemId: string) => {
    if (!confirmOr("Clear submissions for this problem? This cannot be undone.")) return;
    await mockApi.deleteSubmissionsForProblem(problemId);
    closeDrawer();
    await refresh();
  };

  const handlePeekCopy = async (sub: Submission) => {
    const ok = await safeCopy(sub.code || "");
    if (!ok) return;
    setCopiedId(sub.id);
    window.setTimeout(() => setCopiedId(null), 1200);
  };

  const handleDrawerCopy = async () => {
    const ok = await safeCopy(selected?.code || "");
    if (!ok) return;
    setDrawerCopied(true);
    window.setTimeout(() => setDrawerCopied(false), 1200);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Submissions</h1>
          <p className="text-muted-foreground mt-1">
            Your history, failures, and wins — all in one place.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => void refresh()}
            disabled={rows.length === 0}
            title="Refresh"
          >
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </Button>

          <Button
            variant="outline"
            className="gap-2"
            onClick={handleClearAll}
            disabled={rows.length === 0}
            title="Clear all submissions"
          >
            <Trash2 className="w-4 h-4" />
            Clear all
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Total</div>
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-xs text-muted-foreground mt-1">last: {stats.last}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Accepted</div>
          <div className="text-2xl font-bold text-success">{stats.accepted}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">Wrong</div>
          <div className="text-2xl font-bold text-destructive">{stats.wrong}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-muted-foreground">TLE</div>
          <div className="text-2xl font-bold text-warning">{stats.tle}</div>
        </div>
        <div className="glass-card p-4 md:col-span-2">
          <div className="text-sm text-muted-foreground">Acceptance rate</div>
          <div className="text-2xl font-bold">{stats.rate}%</div>
          <div className="text-xs text-muted-foreground mt-1">
            tip: analyze wrong submissions → fix → resubmit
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

          <Button
            type="button"
            size="sm"
            variant={statusFilter === "all" ? "default" : "outline"}
            className={cn("h-8", statusFilter === "all" ? "gradient-primary text-white" : "")}
            onClick={() => setStatusFilter("all")}
          >
            All
          </Button>
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Accepted" ? "default" : "outline"}
            className={cn(
              "h-8",
              statusFilter === "Accepted" ? "gradient-primary text-white" : ""
            )}
            onClick={() => setStatusFilter("Accepted")}
          >
            Accepted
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
          </Button>
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "Other" ? "default" : "outline"}
            className={cn("h-8", statusFilter === "Other" ? "gradient-primary text-white" : "")}
            onClick={() => setStatusFilter("Other")}
          >
            Other
          </Button>

          <div className="ml-auto flex items-center gap-2">
            <Select value={langFilter} onValueChange={setLangFilter}>
              <SelectTrigger className="w-[180px] h-9">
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

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="w-[160px] h-9">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by problem title / id / status / language…"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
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
                setStatusFilter("all");
                setLangFilter("all");
                setSortBy("newest");
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* List */}
      {rows.length === 0 ? (
        <div className="glass-card p-4 text-sm text-muted-foreground">
          No submissions yet. Go solve a problem and hit <span className="font-medium">Submit</span>.
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-4 text-sm text-muted-foreground">
          No results match your filters.
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <ScrollArea className="max-h-[70vh]">
            <div className="divide-y divide-border">
              {limitedGrouped.map((g) => (
                <div key={g.label}>
                  <div className="px-4 py-2 bg-muted/10 flex items-center justify-between">
                    <div className="text-xs font-semibold text-muted-foreground">{g.label}</div>
                    <div className="text-xs text-muted-foreground">{g.items.length} shown</div>
                  </div>

                  <div className="divide-y divide-border">
                    {g.items.map((s, idx) => {
                      const peekOpen = peekId === s.id;

                      return (
                        <div key={s.id} className="bg-background/40">
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18, delay: idx * 0.02 }}
                            className="px-4 py-3 hover:bg-muted/20 transition-colors flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => openDrawer(s)}
                              className="flex items-center gap-3 min-w-0 text-left"
                            >
                              {getStatusIcon(s.status)}

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className={cn("text-sm font-medium truncate", getStatusColor(s.status))}>
                                    {s.status}
                                  </span>

                                  <Badge variant="secondary" className="text-[11px]">
                                    {s.language}
                                  </Badge>

                                  <Badge variant="secondary" className="text-[11px]">
                                    {s.runtime}
                                  </Badge>

                                  <Badge variant="secondary" className="text-[11px]">
                                    {s.memory}
                                  </Badge>
                                </div>

                                <div className="text-xs text-muted-foreground mt-1 truncate">
                                  <span className="font-medium text-foreground">{s.problemTitle}</span>{" "}
                                  <span className="opacity-70">•</span> {s.problemId}{" "}
                                  <span className="opacity-70">•</span>{" "}
                                  <span title={formatFullTime(s.submittedAt)}>
                                    {formatRelativeTime(s.submittedAt)}
                                  </span>
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreVertical className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem onClick={() => openDrawer(s)}>
                                    <ExternalLink className="w-4 h-4 mr-2" />
                                    Open details
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    onClick={async () => {
                                      const ok = await safeCopy(s.code || "");
                                      if (!ok) return;
                                      setCopiedId(s.id);
                                      window.setTimeout(() => setCopiedId(null), 1200);
                                    }}
                                    disabled={!s.code}
                                  >
                                    <Copy className="w-4 h-4 mr-2" />
                                    Copy code
                                  </DropdownMenuItem>

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem onClick={() => void handleDeleteOne(s.id)}>
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>

                                  <DropdownMenuItem onClick={() => void handleClearProblem(s.problemId)}>
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Clear this problem
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 px-2"
                                onClick={() => setPeekId((prev) => (prev === s.id ? null : s.id))}
                                aria-label="Toggle code preview"
                              >
                                <ChevronDown
                                  className={cn(
                                    "w-4 h-4 transition-transform",
                                    peekOpen ? "rotate-180" : "rotate-0"
                                  )}
                                />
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
                                <div className="px-4 py-4 space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-xs text-muted-foreground">Code Preview</div>

                                    <div className="flex items-center gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="gap-2 h-8"
                                        onClick={() => void handlePeekCopy(s)}
                                        disabled={!s.code}
                                      >
                                        {copiedId === s.id ? (
                                          <Check className="w-4 h-4" />
                                        ) : (
                                          <Copy className="w-4 h-4" />
                                        )}
                                        {copiedId === s.id ? "Copied" : "Copy"}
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

                                  <pre className="rounded-xl border border-border bg-background/40 p-3 overflow-x-auto text-xs leading-relaxed">
                                    <code>{s.code}</code>
                                  </pre>

                                  <div className="text-xs text-muted-foreground">
                                    Want to solve again? Open the problem:{" "}
                                    <Link className="underline underline-offset-4" to={`/problems/${s.problemId}`}>
                                      {s.problemId}
                                    </Link>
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
          </ScrollArea>

          <div className="px-4 py-2 bg-muted/10 flex items-center justify-between gap-2">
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
            navigate("/submissions");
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
                <span className="text-xs text-muted-foreground" title={formatFullTime(selected.submittedAt)}>
                  {formatRelativeTime(selected.submittedAt)}
                </span>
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
                {/* Problem */}
                <div className="rounded-xl border border-border bg-muted/10 p-3">
                  <div className="text-xs text-muted-foreground">Problem</div>
                  <div className="text-sm font-medium mt-1">{selected.problemTitle}</div>
                  <div className="text-xs text-muted-foreground mt-1">{selected.problemId}</div>

                  <div className="mt-3 flex items-center gap-2">
                    <Button asChild size="sm" variant="outline" className="h-8 gap-2">
                      <Link to={`/problems/${selected.problemId}`}>
                        <ExternalLink className="w-4 h-4" />
                        Open problem
                      </Link>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-2"
                      onClick={() => void handleClearProblem(selected.problemId)}
                    >
                      <Trash2 className="w-4 h-4" />
                      Clear this problem
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-2"
                      onClick={() => void handleDeleteOne(selected.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </Button>
                  </div>
                </div>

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
                    <div className="text-sm font-medium">{formatFullTime(selected.submittedAt)}</div>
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

                {/* Code actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-muted-foreground">Code</div>

                  <div className="flex items-center gap-2">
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
                {drawerCopied ? (
                  <Check className="w-4 h-4 mr-2" />
                ) : (
                  <Copy className="w-4 h-4 mr-2" />
                )}
                {drawerCopied ? "Copied" : "Copy Code"}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </motion.div>
  );
}
