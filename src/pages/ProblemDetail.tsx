// src/pages/ProblemDetail.tsx
import DiscussionList from "@/components/discuss/DiscussionList";
import ApproachViewer from "@/components/problems/ApproachViewer";
import RunResultsPanel, { RunCaseResult } from "@/components/problems/RunResultsPanel";
import TestcasesPanel from "@/components/problems/TestcasesPanel";
import VisualizerPlayer from "@/components/problems/VisualizerPlayer";
import ProblemSubmissionsPanel from "@/components/submissions/ProblemSubmissionsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/hooks/use-toast";
import { useProgress } from "@/hooks/useProgress";
import { setCurrentStreak, useStreak } from "@/hooks/useStreak";
import { bumpTodaySolvedCount, getDailyGoal, getTodaySolvedCount } from "@/lib/goals";
import { findPatternByProblemSlug, getNextAfterCurrentInPattern } from "@/lib/nextProblem";
import { isSolved, toggleSolved } from "@/lib/progress";
import { mockApi } from "@/mock/api";
import type { Problem } from "@/mock/types";
import type { Monaco } from "@monaco-editor/react";
import Editor from "@monaco-editor/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Copy,
  Lightbulb,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  PanelBottomClose,
  PanelBottomOpen,
  Play,
  PlayCircle,
  Send
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import remarkGfm from "remark-gfm";

type Language = "javascript" | "python" | "java" | "cpp";

const languageOptions: { value: Language; label: string; monacoId: string }[] = [
  { value: "javascript", label: "JavaScript", monacoId: "javascript" },
  { value: "python", label: "Python", monacoId: "python" },
  { value: "java", label: "Java", monacoId: "java" },
  { value: "cpp", label: "C++", monacoId: "cpp" },
];

type BottomTab = "testcases" | "io" | "output" | "submissions";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// ---------- Monaco theme (transparent to match glass cards) ----------
const MONACO_THEME_DARK = "dsa2-dark";
const MONACO_THEME_LIGHT = "dsa2-light";

function ensureMonacoThemes(monaco: Monaco) {
  const anyMonaco = monaco as any;
  if (anyMonaco.__dsa2ThemesDefined) return;
  anyMonaco.__dsa2ThemesDefined = true;

  monaco.editor.defineTheme(MONACO_THEME_DARK, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6A9955" },
      { token: "string", foreground: "CE9178" },
      { token: "keyword", foreground: "569CD6" },
      { token: "number", foreground: "B5CEA8" },
      { token: "type.identifier", foreground: "4EC9B0" },
    ],
    colors: {
      "editor.background": "#00000000",
      "editorGutter.background": "#00000000",
      "editor.selectionBackground": "#2563EB55",
      "editor.inactiveSelectionBackground": "#2563EB33",
      "editor.lineHighlightBackground": "#FFFFFF08",
      "editor.lineHighlightBorder": "#00000000",
      "editorCursor.foreground": "#E5E7EB",
      "editorIndentGuide.background": "#FFFFFF12",
      "editorIndentGuide.activeBackground": "#FFFFFF22",
      "scrollbarSlider.background": "#FFFFFF12",
      "scrollbarSlider.hoverBackground": "#FFFFFF1E",
      "scrollbarSlider.activeBackground": "#FFFFFF28",
    },
  });

  monaco.editor.defineTheme(MONACO_THEME_LIGHT, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "008000" },
      { token: "string", foreground: "A31515" },
      { token: "keyword", foreground: "0000FF" },
      { token: "number", foreground: "098658" },
      { token: "type.identifier", foreground: "267F99" },
    ],
    colors: {
      "editor.background": "#00000000",
      "editorGutter.background": "#00000000",
      "editor.selectionBackground": "#2563EB33",
      "editor.inactiveSelectionBackground": "#2563EB1F",
      "editor.lineHighlightBackground": "#00000006",
      "editor.lineHighlightBorder": "#00000000",
      "editorCursor.foreground": "#111827",
      "editorIndentGuide.background": "#00000012",
      "editorIndentGuide.activeBackground": "#00000022",
      "scrollbarSlider.background": "#00000012",
      "scrollbarSlider.hoverBackground": "#0000001E",
      "scrollbarSlider.activeBackground": "#00000028",
    },
  });
}

export default function ProblemDetail() {
  const { slug } = useParams<{ slug: string }>();
  const streak = useStreak();

  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();
  const [runResults, setRunResults] = useState<RunCaseResult[]>([]);

  const { solved } = useProgress();
  const solvedNow = useMemo(() => (slug ? solved.has(slug) : false), [solved, slug]);

  const [problem, setProblem] = useState<Problem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");

  const [output, setOutput] = useState<{
    status: string;
    output: string;
    time?: string;
    memory?: string;
  } | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showHints, setShowHints] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);

  const [activeTab, setActiveTab] = useState("description");
  const [selectedApproachId, setSelectedApproachId] = useState<string | null>(null);

  // ✅ submissions refresh trigger
  const [submissionsRefreshKey, setSubmissionsRefreshKey] = useState(0);

  const navigate = useNavigate();

  // =========================
  // ✅ Resizable split
  // =========================
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const [leftPct, setLeftPct] = useState<number>(() => {
    const raw = localStorage.getItem("dsa2_problem_split_left_pct");
    const v = Number(raw);
    return Number.isFinite(v) ? clamp(v, 35, 70) : 50;
  });

  // =========================
  // ✅ Fullscreen editor overlay
  // =========================
  const [editorFullscreen, setEditorFullscreen] = useState(false);

  // =========================
  // ✅ ONE bottom panel (Testcases + Input + Output + Submissions)
  // =========================
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState<BottomTab>("testcases");
  const [bottomHeight, setBottomHeight] = useState<number>(() => {
    const raw = localStorage.getItem("dsa2_problem_bottom_height");
    const v = Number(raw);
    // ✅ smaller max to avoid mashup
    return Number.isFinite(v) ? clamp(v, 160, 320) : 260;
  });
  const bottomDragRef = useRef(false);

  // =========================
  // ✅ Testcases: sample + custom local
  // =========================
  const [tcMode, setTcMode] = useState<"sample" | "custom">("sample");
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);
  const [customCases, setCustomCases] = useState<Array<{ id: string; input: string; expected: string }>>([
    { id: "c1", input: "", expected: "" },
    { id: "c2", input: "", expected: "" },
  ]);
  const [selectedCustomId, setSelectedCustomId] = useState(customCases[0]?.id ?? "c1");

  const selectedApproach =
    problem?.approaches?.find((a) => a.id === selectedApproachId) ??
    problem?.approaches?.find((a) => a.level === "best") ??
    problem?.approaches?.[0];

  const pattern = useMemo(() => (slug ? findPatternByProblemSlug(slug) : null), [slug]);

  const nextSlug = useMemo(() => {
    if (!slug || !pattern) return null;
    return getNextAfterCurrentInPattern(pattern.id, slug, solved);
  }, [pattern, slug, solved]);

  // ---------- fetch problem ----------
  useEffect(() => {
    let alive = true;
    if (!slug) return;

    setIsLoading(true);
    setProblem(null);

    (async () => {
      try {
        const data = await mockApi.getProblem(slug);
        if (!alive) return;

        setProblem(data);
        setIsLoading(false);

        const best = data?.approaches?.find((a) => a.level === "best") ?? data?.approaches?.[0];
        setSelectedApproachId(best?.id ?? null);

        setCode(data?.starterCode?.[language] || "");

        // reset testcase selection
        setSelectedSampleIdx(0);
        setTcMode("sample");
      } catch (err: any) {
        if (!alive) return;

        setProblem(null);
        setIsLoading(false);

        toast({
          title: "Problem not found",
          description: `Slug: ${slug}`,
          variant: "destructive",
        });
      }
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (problem) setCode(problem.starterCode[language] || "");
  }, [language, problem]);

  useEffect(() => {
    if (!slug) return;
    localStorage.setItem("dsa2_last_problem_slug", slug);
  }, [slug]);

  // ---------- Resizable split handlers ----------
  const onStartSplitDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
  };

  useEffect(() => {
    const onMove = (ev: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const pct = (x / rect.width) * 100;

      const clamped = clamp(pct, 35, 70);
      setLeftPct(clamped);
    };

    const onUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("dsa2_problem_split_left_pct", String(leftPct));
  }, [leftPct]);

  // ---------- Bottom drawer resize ----------
  const onStartBottomDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    bottomDragRef.current = true;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "row-resize";
  };

  useEffect(() => {
    const onMove = (ev: MouseEvent) => {
      if (!bottomDragRef.current) return;
      const vh = window.innerHeight;
      const h = vh - ev.clientY;
      // ✅ smaller max to avoid mashup
      const clamped = clamp(h, 160, 320);
      setBottomHeight(clamped);
    };

    const onUp = () => {
      if (!bottomDragRef.current) return;
      bottomDragRef.current = false;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      localStorage.setItem("dsa2_problem_bottom_height", String(bottomHeight));
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [bottomHeight]);

  // ---------- Fullscreen: Esc to exit ----------
  useEffect(() => {
    if (!editorFullscreen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditorFullscreen(false);
    };
    window.addEventListener("keydown", onKey);

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [editorFullscreen]);

  // ---------- helpers ----------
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

  const toggleHint = (index: number) => {
    setShowHints((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const copyCode = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code || "");
        setCopied(true);
        toast({ title: "Copied ✅", description: "Code copied to clipboard." });
        setTimeout(() => setCopied(false), 1500);
        return;
      }

      const textarea = document.createElement("textarea");
      textarea.value = code || "";
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "0";
      textarea.setAttribute("readonly", "true");
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);

      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);

      if (!ok) throw new Error("execCommand copy failed");

      setCopied(true);
      toast({ title: "Copied ✅", description: "Code copied to clipboard." });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      toast({
        title: "Copy failed",
        description: "Clipboard blocked by browser. Try HTTPS or allow clipboard permission.",
        variant: "destructive",
      });
    }
  };

  const copyText = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast({ title: "Copied ✅", description: "Copied to clipboard." });
        return;
      }
    } catch {}

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();

      const ok = document.execCommand("copy");
      document.body.removeChild(ta);

      if (!ok) throw new Error("execCommand failed");

      toast({ title: "Copied ✅", description: "Copied to clipboard." });
    } catch {
      toast({
        title: "Copy blocked",
        description: "Browser blocked clipboard access. Use Ctrl/Cmd+C.",
        variant: "destructive",
      });
    }
  };

  const mapSubmissionLangToEditor = (lang: string) => {
    const v = String(lang || "").toLowerCase();
    if (v.includes("javascript") || v === "js") return "javascript";
    if (v.includes("python")) return "python";
    if (v.includes("java")) return "java";
    if (v.includes("c++") || v.includes("cpp")) return "cpp";
    return "javascript";
  };

  const onToggleSolved = () => {
    if (!slug) return;
    const nowSolved = !isSolved(slug);
    toggleSolved(slug);
    toast({
      title: nowSolved ? "Marked solved ✅" : "Marked unsolved",
      description: problem?.title ?? slug,
    });
  };

  // -------- Shared Monaco options (UX upgrade) --------
  const monacoOptions = useMemo(
    () => ({
      minimap: { enabled: false },
      fontSize: 14,
      lineHeight: 24,
      fontFamily:
        "JetBrains Mono, Fira Code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      padding: { top: 16, bottom: 16 },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      cursorSmoothCaretAnimation: "on" as const,
      renderWhitespace: "boundary" as const,
      wordWrap: "on" as const,
      tabSize: 2,
      folding: true,
    }),
    []
  );

  // ---------- run/submit ----------
  const handleRun = async () => {
    if (!problem) return;
  
    setIsRunning(true);
    setOutput(null);
    setRunResults([]);
  
    setBottomOpen(true);
    setBottomTab("output");
  
    // MOCK execution per testcase
    const results: RunCaseResult[] = problem.examples.map((ex, idx) => ({
      id: `ex-${idx}`,
      label: `Example ${idx + 1}`,
      input: ex.input,
      expected: ex.output,
      output: ex.output, // mock match
      status: "Passed",
      runtimeMs: 8 + idx * 2,
      memoryMb: 42,
    }));
  
    if (customInput.trim()) {
      results.push({
        id: "custom",
        label: "Custom Input",
        input: customInput,
        expected: "",
        output: "Mock Output",
        status: "Passed",
        runtimeMs: 11,
        memoryMb: 42,
      });
    }
  
    await new Promise((r) => setTimeout(r, 800));
  
    setRunResults(results);
  
    setIsRunning(false);
  };
  

  const handleSubmit = async () => {
    if (!problem || !slug) return;
    setIsSubmitting(true);

    setBottomOpen(true);
    setBottomTab("output");

    try {
      const result = await mockApi.submitCode(problem.id, code, language);
      setRunResults([
        {
          id: "submit",
          label: "Submission",
          input: "",
          expected: "",
          output: result.status,
          status: result.status === "Accepted" ? "Passed" : "Failed",
          runtimeMs: parseInt(result.runtime),
          memoryMb: parseInt(result.memory),
        },
      ]);
      setOutput({
        status: result.status === "Accepted" ? "success" : "error",
        output: result.status,
        time: result.runtime,
        memory: result.memory,
      });

      toast({
        title: result.status === "Accepted" ? "Accepted! 🎉" : "Submission Result",
        description:
          result.status === "Accepted"
            ? `Runtime: ${result.runtime} | Memory: ${result.memory}`
            : "Try again with a different approach.",
        variant: result.status === "Accepted" ? "default" : "destructive",
      });

      setSubmissionsRefreshKey((k) => k + 1);

      if (result.status === "Accepted") {
        const wasSolved = isSolved(slug);

        if (!wasSolved) {
          toggleSolved(slug);
          bumpTodaySolvedCount(1);

          const goal = getDailyGoal();
          const todaySolved = getTodaySolvedCount();

          if (goal > 0 && todaySolved === goal) {
            const curr = Number(localStorage.getItem("dsa2_streak_current_v1") ?? "0") || 0;
            setCurrentStreak(curr + 1);
          }
        }

        const updatedSolved = new Set(solved);
        updatedSolved.add(slug);

        const next = pattern
          ? getNextAfterCurrentInPattern(pattern.id, slug, updatedSolved)
          : null;

        if (next) {
          toast({
            title: "Next up 🚀",
            description: "Taking you to the next unsolved problem.",
          });
          navigate(`/problems/${next}`);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- Bottom panel content ----------
  const OutputBox = () => (
    <RunResultsPanel
      isRunning={isRunning}
      results={runResults}
      emptyText="Run or Submit to see testcase results"
    />
  );
  

  const CustomInputBox = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium">Custom Input</div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() => setCustomInput("")}
          >
            Clear
          </Button>
        </div>
      </div>

      <Textarea
        placeholder="Enter custom input here..."
        value={customInput}
        onChange={(e) => setCustomInput(e.target.value)}
        className="font-mono text-sm min-h-[120px] resize-none"
      />

      <div className="text-xs text-muted-foreground">
        Tip: Use custom input to test edge cases quickly.
      </div>
    </div>
  );

  // ---------------- Loading / Not found ----------------
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2">Problem not found</h2>
        <p className="text-muted-foreground mb-4">The problem you're looking for doesn't exist.</p>
        <Button asChild>
          <Link to="/problems">Back to Problems</Link>
        </Button>
      </div>
    );
  }

  // ---------------- Main ----------------
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-[calc(100vh-7rem)] flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/problems">
              <ChevronLeft className="w-5 h-5" />
            </Link>
          </Button>

          <div>
            <h1 className="text-xl font-bold">{problem.title}</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`badge-${problem.difficulty.toLowerCase()}`}>
                {problem.difficulty}
              </span>

              {problem.topics.slice(0, 4).map((topic) => (
                <Badge key={topic} variant="secondary" className="text-xs">
                  {topic}
                </Badge>
              ))}

              {solvedNow && (
                <Badge className="text-xs bg-green-500/15 text-green-600 border border-green-500/30">
                  Solved
                </Badge>
              )}

              <Badge variant="secondary" className="text-xs">
                🔥 {streak.currentStreak}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                Today {streak.todayCount}/{streak.dailyGoal}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pattern && (
            <Button asChild variant="outline">
              <Link to={`/patterns/${pattern.id}`}>Back to {pattern.title}</Link>
            </Button>
          )}

          {nextSlug && (
            <Button asChild className="gradient-primary text-white">
              <Link to={`/problems/${nextSlug}`}>Next Unsolved →</Link>
            </Button>
          )}

          <Button
            variant={solvedNow ? "default" : "outline"}
            className={solvedNow ? "gradient-primary text-white" : ""}
            onClick={onToggleSolved}
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            {solvedNow ? "Solved" : "Mark Solved"}
          </Button>

          <Button variant="outline" size="icon">
            <Bookmark className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main Content (Resizable split) */}
      <div ref={containerRef} className="flex-1 min-h-0 flex gap-0">
        {/* Left Panel */}
        <div
          className="glass-card overflow-hidden flex flex-col min-w-[360px]"
          style={{ width: `${leftPct}%` }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
            <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 overflow-x-auto">
              <TabsTrigger
                value="description"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Description
              </TabsTrigger>

              <TabsTrigger
                value="hints"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <Lightbulb className="w-4 h-4 mr-2" />
                Hints
              </TabsTrigger>

              <TabsTrigger
                value="approach"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <Lightbulb className="w-4 h-4 mr-2" />
                Approach
              </TabsTrigger>

              <TabsTrigger
                value="visualizer"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <PlayCircle className="w-4 h-4 mr-2" />
                Visualizer
              </TabsTrigger>

              <TabsTrigger
                value="solution"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <Lock className="w-4 h-4 mr-2" />
                Solution
              </TabsTrigger>

              <TabsTrigger
                value="discuss"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Discuss
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto p-4 min-h-0">
              <TabsContent value="description" className="mt-0 h-full">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      pre: ({ children, ...props }) => (
                        <pre
                          {...props}
                          className="bg-muted/40 border border-border rounded-lg p-4 overflow-x-auto"
                        >
                          {children}
                        </pre>
                      ),
                      code: ({ children, ...props }) => (
                        <code
                          {...props}
                          className="font-mono text-sm bg-muted/40 px-1 py-0.5 rounded"
                        >
                          {children}
                        </code>
                      ),
                      blockquote: ({ children, ...props }) => (
                        <blockquote
                          {...props}
                          className="border-l-4 border-primary/40 pl-4 italic text-muted-foreground"
                        >
                          {children}
                        </blockquote>
                      ),
                      ul: ({ children, ...props }) => (
                        <ul {...props} className="list-disc pl-6 space-y-1">
                          {children}
                        </ul>
                      ),
                      ol: ({ children, ...props }) => (
                        <ol {...props} className="list-decimal pl-6 space-y-1">
                          {children}
                        </ol>
                      ),
                    }}
                  >
                    {problem.description}
                  </ReactMarkdown>

                  <h3 className="text-lg font-semibold mt-6 mb-3">Examples</h3>

                  <div className="space-y-4">
                    {problem.examples.map((example, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-border bg-card/40 overflow-hidden"
                      >
                        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/20">
                          <div className="font-medium">Example {i + 1}</div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              copyText(
                                `Input:\n${example.input}\n\nOutput:\n${example.output}`
                              )
                            }
                            className="gap-2"
                          >
                            <Copy className="w-4 h-4" />
                            Copy
                          </Button>
                        </div>

                        <div className="p-4 space-y-3">
                          <div>
                            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                              Input
                            </div>
                            <pre className="rounded-lg border border-border bg-muted/30 p-3 overflow-x-auto text-sm">
                              <code className="font-mono">{example.input}</code>
                            </pre>
                          </div>

                          <div>
                            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                              Output
                            </div>
                            <pre className="rounded-lg border border-border bg-muted/30 p-3 overflow-x-auto text-sm">
                              <code className="font-mono">{example.output}</code>
                            </pre>
                          </div>

                          {example.explanation && (
                            <div className="rounded-lg border border-border bg-muted/10 p-3">
                              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                                Explanation
                              </div>
                              <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                                {example.explanation}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 className="text-lg font-semibold mt-6 mb-3">Constraints</h3>

                  <div className="flex flex-wrap gap-2 overflow-y-auto p-4 pb-8 min-h-0">
                    {problem.constraints.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center rounded-lg border border-border bg-muted/20 px-3 py-1.5 font-mono text-xs text-muted-foreground"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="hints" className="mt-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      {problem.hints.length} hint{problem.hints.length > 1 ? "s" : ""}
                    </p>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowHints(problem.hints.map((_, i) => i))}
                      >
                        Expand all
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowHints([])}
                      >
                        Collapse all
                      </Button>
                    </div>
                  </div>

                  {problem.hints.map((hint, i) => {
                    const open = showHints.includes(i);

                    return (
                      <div
                        key={i}
                        className="border border-border rounded-xl overflow-hidden bg-muted/20"
                      >
                        <button
                          type="button"
                          onClick={() => toggleHint(i)}
                          className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-muted">
                              Hint {i + 1}
                            </span>
                          </div>

                          <motion.div
                            animate={{ rotate: open ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="shrink-0"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </motion.div>
                        </button>

                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              key="content"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: "easeInOut" }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 pb-4 text-muted-foreground">{hint}</div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="approach" className="mt-0">
              <ApproachViewer
                approaches={problem.approaches}
                selectedId={selectedApproachId}
                onSelect={setSelectedApproachId}
              />
 
              </TabsContent>

              <TabsContent value="visualizer" className="mt-0">
                <VisualizerPlayer steps={selectedApproach?.visualSteps} />
              </TabsContent>

              <TabsContent value="solution" className="mt-0">
                {user?.plan === "pro" ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto">
                      <code>{problem.solution || "Solution coming soon..."}</code>
                    </pre>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Lock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-semibold mb-2">Unlock Solutions</h3>
                    <p className="text-muted-foreground mb-4">
                      Upgrade to Pro to access detailed solutions for all problems.
                    </p>
                    <Button className="gradient-primary text-white">Upgrade to Pro</Button>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="discuss" className="mt-0">
                <DiscussionList problemSlug={problem.slug} />
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Divider (drag) */}
        <div
          className="relative w-3 shrink-0 cursor-col-resize select-none"
          onMouseDown={onStartSplitDrag}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
          title="Drag to resize"
        >
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-border" />
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 opacity-0 hover:opacity-100 transition-opacity">
            <div className="h-full w-full bg-primary/10 rounded-full" />
          </div>
        </div>

        {/* Right Panel - Editor */}
        <div className="glass-card overflow-hidden flex flex-col flex-1 min-w-0">
          {/* Top editor header */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <div className="flex items-center gap-2 min-w-0">
              <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languageOptions.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 h-9"
                onClick={() => setEditorFullscreen(true)}
                title="Fullscreen editor (Esc to exit)"
              >
                <Maximize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Fullscreen</span>
              </Button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="ghost" size="icon" onClick={() => void copyCode()} title="Copy code">
                {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {/* Editor + bottom */}
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Monaco editor */}
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                language={languageOptions.find((l) => l.value === language)?.monacoId}
                value={code}
                onChange={(value) => setCode(value || "")}
                theme={theme === "dark" ? MONACO_THEME_DARK : MONACO_THEME_LIGHT}
                onMount={(editor, monaco) => {
                  ensureMonacoThemes(monaco);
                  monaco.editor.setTheme(theme === "dark" ? MONACO_THEME_DARK : MONACO_THEME_LIGHT);
                  editor.updateOptions({ padding: { top: 16, bottom: 16 } });
                }}
                options={monacoOptions as any}
              />
            </div>

            {/* Sticky Run/Submit bar (minimal, no mashup) */}
            <div className="sticky bottom-0 z-20 border-t border-border bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/50">
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 h-9"
                  onClick={() => setBottomOpen((v) => !v)}
                  title={bottomOpen ? "Hide bottom panel" : "Show bottom panel"}
                >
                  {bottomOpen ? (
                    <PanelBottomClose className="w-4 h-4" />
                  ) : (
                    <PanelBottomOpen className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {bottomOpen ? "Hide panel" : "Show panel"}
                  </span>
                  <span className="sm:hidden">Panel</span>
                </Button>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    onClick={handleRun}
                    disabled={isRunning}
                    className="gap-2 h-9"
                  >
                    {isRunning ? (
                      <div className="w-4 h-4 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Run
                  </Button>

                  <Button
                    className="gradient-primary text-white gap-2 h-9"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Submit
                  </Button>
                </div>
              </div>
            </div>

            {/* ✅ ONE Bottom panel: Testcases + Input + Output + Submissions */}
            <AnimatePresence initial={false}>
              {bottomOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: bottomHeight, opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="border-t border-border bg-muted/10 overflow-hidden"
                >
                  {/* drag handle */}
                  <div
                    className="h-2 cursor-row-resize flex items-center justify-center"
                    onMouseDown={onStartBottomDrag}
                    title="Drag to resize"
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize bottom panel"
                  >
                    <div className="h-1 w-12 rounded-full bg-border" />
                  </div>

                  <div className="h-[calc(100%-0.5rem)] px-4 pb-4 flex flex-col min-h-0">
                    <Tabs
                      value={bottomTab}
                      onValueChange={(v) => setBottomTab(v as BottomTab)}
                      className="flex flex-col min-h-0"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <TabsList className="h-9">
                          <TabsTrigger value="testcases">Testcases</TabsTrigger>
                          <TabsTrigger value="io">Custom Input</TabsTrigger>
                          <TabsTrigger value="output">Output</TabsTrigger>
                          <TabsTrigger value="submissions">Submissions</TabsTrigger>
                        </TabsList>

                        {/* optional tiny hint */}
                        <div className="text-xs text-muted-foreground hidden md:block">
                          last submit:{" "}
                          <span className="opacity-90">
                            {formatRelativeTime(new Date().toISOString())}
                          </span>
                        </div>
                      </div>

                      {/* scroll area for panel content */}
                      <div className="mt-3 flex-1 min-h-0 overflow-auto">
                      <TabsContent value="testcases" className="mt-0 h-full">
  <TestcasesPanel
    problemKey={problem.slug}
    examples={problem.examples}
    onUseAsCustomInput={(input) => {
      setCustomInput(input);
      setBottomTab("io");
      setBottomOpen(true);
      toast({
        title: "Input ready ✅",
        description: "Testcase copied to Custom Input",
      });
    }}
    onCopy={(text) => {
      navigator.clipboard.writeText(text);
      toast({ title: "Copied ✅" });
    }}
  />
</TabsContent>


                        <TabsContent value="io" className="mt-0">
                          <CustomInputBox />
                        </TabsContent>

                        <TabsContent value="output" className="mt-0">
                          <OutputBox />
                        </TabsContent>

                        <TabsContent value="submissions" className="mt-0">
                          <ProblemSubmissionsPanel
                            problemId={problem.id}
                            refreshKey={submissionsRefreshKey}
                            onLoadInEditor={(sub) => {
                              const nextLang = mapSubmissionLangToEditor(sub.language);
                              setLanguage(nextLang as any);
                              setCode(sub.code || "");
                              toast({ title: "Loaded ✅", description: "Submission loaded into editor." });
                            }}
                          />
                        </TabsContent>
                      </div>
                    </Tabs>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Fullscreen Editor Overlay */}
      <AnimatePresence>
        {editorFullscreen && (
          <motion.div
            className="fixed inset-0 z-[100] bg-background/80 backdrop-blur"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 p-3 md:p-6">
              <div className="h-full w-full glass-card overflow-hidden flex flex-col border border-border">
                {/* Top bar */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
                      <SelectTrigger className="w-[160px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languageOptions.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Badge variant="secondary" className="text-xs">
                      Esc to exit
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => void copyCode()}>
                      {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => setEditorFullscreen(false)}
                    >
                      <Minimize2 className="w-4 h-4" />
                      Exit
                    </Button>
                  </div>
                </div>

                {/* Editor */}
                <div className="flex-1 min-h-0">
                  <Editor
                    height="100%"
                    language={languageOptions.find((l) => l.value === language)?.monacoId}
                    value={code}
                    onChange={(value) => setCode(value || "")}
                    theme={theme === "dark" ? MONACO_THEME_DARK : MONACO_THEME_LIGHT}
                    onMount={(editor, monaco) => {
                      ensureMonacoThemes(monaco);
                      monaco.editor.setTheme(theme === "dark" ? MONACO_THEME_DARK : MONACO_THEME_LIGHT);
                      editor.updateOptions({ padding: { top: 16, bottom: 16 } });
                    }}
                    options={monacoOptions as any}
                  />
                </div>

                {/* Sticky run/submit bar */}
                <div className="border-t border-border bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/50">
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => {
                          setBottomOpen(true);
                          setBottomTab("testcases");
                        }}
                      >
                        <PanelBottomOpen className="w-4 h-4" />
                        Panel
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setBottomOpen(true);
                          setBottomTab("io");
                        }}
                      >
                        Input
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setBottomOpen(true);
                          setBottomTab("output");
                        }}
                      >
                        Output
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setBottomOpen(true);
                          setBottomTab("submissions");
                        }}
                      >
                        Submissions
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" onClick={handleRun} disabled={isRunning} className="gap-2">
                        {isRunning ? (
                          <div className="w-4 h-4 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                        Run
                      </Button>

                      <Button className="gradient-primary text-white gap-2" onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        Submit
                      </Button>
                    </div>
                  </div>

                  {/* Compact panel in fullscreen */}
                  <AnimatePresence initial={false}>
                    {bottomOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 280, opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="border-t border-border bg-muted/10 overflow-hidden"
                      >
                        <div className="px-4 py-4 h-full overflow-auto">
                          <Tabs value={bottomTab} onValueChange={(v) => setBottomTab(v as BottomTab)}>
                            <TabsList className="h-9">
                              <TabsTrigger value="testcases">Testcases</TabsTrigger>
                              <TabsTrigger value="io">Custom Input</TabsTrigger>
                              <TabsTrigger value="output">Output</TabsTrigger>
                              <TabsTrigger value="submissions">Submissions</TabsTrigger>
                            </TabsList>

                            <div className="mt-3">
                            <TabsContent value="testcases" className="mt-0 h-full">
  <TestcasesPanel
    problemKey={problem.slug}
    examples={problem.examples}
    onUseAsCustomInput={(input) => {
      setCustomInput(input);
      setBottomTab("io");
      setBottomOpen(true);
      toast({
        title: "Input ready ✅",
        description: "Testcase copied to Custom Input",
      });
    }}
    onCopy={(text) => {
      navigator.clipboard.writeText(text);
      toast({ title: "Copied ✅" });
    }}
  />
</TabsContent>


                              <TabsContent value="io" className="mt-0">
                                <CustomInputBox />
                              </TabsContent>

                              <TabsContent value="output" className="mt-0">
                                <OutputBox />
                              </TabsContent>

                              <TabsContent value="submissions" className="mt-0">
                                <ProblemSubmissionsPanel
                                  problemId={problem.id}
                                  refreshKey={submissionsRefreshKey}
                                  onLoadInEditor={(sub) => {
                                    const nextLang = mapSubmissionLangToEditor(sub.language);
                                    setLanguage(nextLang as any);
                                    setCode(sub.code || "");
                                    toast({ title: "Loaded ✅", description: "Submission loaded into editor." });
                                  }}
                                />
                              </TabsContent>
                            </div>
                          </Tabs>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
