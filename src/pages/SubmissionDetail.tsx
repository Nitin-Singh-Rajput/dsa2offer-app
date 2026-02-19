// src/pages/submissions/SubmissionDetailPage.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { mockApi } from "@/mock/api";
import type { Submission } from "@/mock/types";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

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
      return <CheckCircle2 className="w-5 h-5 text-success" />;
    case "Wrong Answer":
      return <XCircle className="w-5 h-5 text-destructive" />;
    case "Time Limit Exceeded":
      return <Clock className="w-5 h-5 text-warning" />;
    default:
      return <AlertCircle className="w-5 h-5 text-destructive" />;
  }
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
    return !!ok;
  } catch {
    return false;
  }
}

async function deleteSubmissionSafe(id: string) {
  try {
    if (typeof (mockApi as any).deleteSubmission === "function") {
      await (mockApi as any).deleteSubmission(id);
      return true;
    }
  } catch {}

  try {
    const key = "dsa2_submissions_v1";
    const raw = localStorage.getItem(key);
    const all: Submission[] = raw ? JSON.parse(raw) : [];
    const keep = all.filter((s) => String((s as any).id) !== String(id));
    localStorage.setItem(key, JSON.stringify(keep));
    return true;
  } catch {
    return false;
  }
}

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [sub, setSub] = useState<Submission | null>(null);
  const [copied, setCopied] = useState(false);

  const submissionId = useMemo(() => decodeURIComponent(String(id || "")), [id]);

  useEffect(() => {
    let alive = true;

    if (!submissionId) {
      setSub(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    mockApi
      .getSubmissions()
      .then((all) => {
        if (!alive) return;
        const found = all.find((s) => String((s as any).id) === String(submissionId)) ?? null;
        setSub(found);
      })
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [submissionId]);

  const onCopy = async () => {
    const ok = await copyToClipboard(sub?.code || "");
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const onDelete = async () => {
    if (!sub) return;
    const ok = window.confirm("Delete this submission?\n\nThis cannot be undone.");
    if (!ok) return;

    const success = await deleteSubmissionSafe(String((sub as any).id));
    if (success) navigate("/submissions");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="space-y-3">
        <Button asChild variant="outline" size="sm" className="gap-2">
          <Link to="/submissions">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </Button>
        <div className="rounded-xl border border-border bg-muted/10 p-4 text-sm text-muted-foreground">
          Submission not found.
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* Top */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Button asChild variant="ghost" size="icon">
              <Link to="/submissions">
                <ArrowLeft className="w-5 h-5" />
              </Link>
            </Button>

            <div className="flex items-center gap-2">
              {getStatusIcon(sub.status)}
              <h1 className="text-xl font-bold">Submission</h1>
            </div>

            <Badge variant="secondary" className="text-[11px]">
              {sub.language}
            </Badge>
            <Badge variant="secondary" className="text-[11px]">
              problem: {String((sub as any).problemId)}
            </Badge>
          </div>

          <div className="text-xs text-muted-foreground mt-1">
            {formatFullTime(sub.submittedAt)} <span className="opacity-70">•</span>{" "}
            {formatRelativeTime(sub.submittedAt)}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" className="h-8 gap-2" onClick={onCopy} disabled={!sub.code}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>

          <Button variant="outline" size="sm" className="h-8 gap-2" onClick={onDelete}>
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-2"
            onClick={() => navigate(`/problems/${encodeURIComponent(String((sub as any).problemId))}`)}
            title="Open problem (uses problemId as slug if your router uses slug; adjust if needed)"
          >
            <ExternalLink className="w-4 h-4" />
            Problem
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-muted/10 p-3">
          <div className="text-xs text-muted-foreground">Status</div>
          <div className="text-sm font-medium mt-1">{sub.status}</div>
        </div>
        <div className="rounded-xl border border-border bg-muted/10 p-3">
          <div className="text-xs text-muted-foreground">Runtime</div>
          <div className="text-sm font-medium mt-1">{sub.runtime ?? "—"}</div>
        </div>
        <div className="rounded-xl border border-border bg-muted/10 p-3">
          <div className="text-xs text-muted-foreground">Memory</div>
          <div className="text-sm font-medium mt-1">{sub.memory ?? "—"}</div>
        </div>
      </div>

      {/* Failed case */}
      {(sub as any)?.failedCase && sub.status !== "Accepted" && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-3">
          <div className="text-sm font-medium text-destructive">Failed Testcase</div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Input</div>
            <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
              <code className="font-mono whitespace-pre-wrap">
                {(sub as any).failedCase.input}
              </code>
            </pre>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Expected</div>
            <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
              <code className="font-mono whitespace-pre-wrap">
                {(sub as any).failedCase.expected}
              </code>
            </pre>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Your Output</div>
            <pre className="rounded-lg border border-border bg-background/40 p-3 overflow-x-auto text-xs">
              <code className="font-mono whitespace-pre-wrap">
                {(sub as any).failedCase.output}
              </code>
            </pre>
          </div>
        </div>
      )}

      {/* Code */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="px-3 py-2 bg-muted/10 flex items-center justify-between">
          <div className="text-sm font-medium">Code</div>
          <div className="text-xs text-muted-foreground">{sub.language}</div>
        </div>

        <Separator />

        <ScrollArea className="max-h-[520px]">
          <pre className="p-3 text-xs leading-relaxed overflow-x-auto">
            <code className="font-mono">{sub.code}</code>
          </pre>
        </ScrollArea>
      </div>
    </motion.div>
  );
}
