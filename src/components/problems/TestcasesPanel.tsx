import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Check, Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Example = {
  input: string;
  output: string;
  explanation?: string;
};

type StoredCase = {
  id: string;
  name: string;
  input: string;
  expected?: string;
  createdAt: string;
};

type Props = {
  problemKey: string; // slug or id (unique per problem)
  examples: Example[];

  // ✅ integrate with your existing state/actions
  onUseAsCustomInput: (input: string) => void;
  onCopy?: (text: string) => void;
};

const STORE_PREFIX = "dsa2_testcases_v1::";

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function uid() {
  return `tc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function TestcasesPanel({ problemKey, examples, onUseAsCustomInput, onCopy }: Props) {
  const storageKey = `${STORE_PREFIX}${String(problemKey || "unknown").trim()}`;

  // Left list selection:
  const [activeTab, setActiveTab] = useState<"sample" | "custom">("sample");
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeCustomId, setActiveCustomId] = useState<string | null>(null);

  // Persisted custom cases:
  const [customCases, setCustomCases] = useState<StoredCase[]>([]);

  // Add form:
  const [newName, setNewName] = useState("");
  const [newInput, setNewInput] = useState("");
  const [newExpected, setNewExpected] = useState("");

  // UI feedback
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const items = safeJsonParse<StoredCase[]>(localStorage.getItem(storageKey), []);
    setCustomCases(Array.isArray(items) ? items : []);
    // reset selection on problem change
    setActiveTab("sample");
    setActiveIndex(0);
    setActiveCustomId(null);
    setNewName("");
    setNewInput("");
    setNewExpected("");
  }, [storageKey]);

  const persistCustom = (items: StoredCase[]) => {
    setCustomCases(items);
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  };

  const activeSample = examples?.[activeIndex] ?? null;

  const activeCustom = useMemo(() => {
    if (!activeCustomId) return null;
    return customCases.find((c) => c.id === activeCustomId) ?? null;
  }, [activeCustomId, customCases]);

  const activeCase = activeTab === "sample" ? activeSample : activeCustom;

  const handleCopy = async (text: string) => {
    const payload = text || "";
    if (!payload) return;

    if (onCopy) {
      onCopy(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
        return;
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
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  };

  const addCustom = () => {
    const name = newName.trim() || `Case ${customCases.length + 1}`;
    const input = newInput.trim();
    const expected = newExpected.trim();

    if (!input) return;

    const created: StoredCase = {
      id: uid(),
      name,
      input,
      expected: expected || undefined,
      createdAt: new Date().toISOString(),
    };

    const next = [created, ...customCases];
    persistCustom(next);

    setActiveTab("custom");
    setActiveCustomId(created.id);
    setNewName("");
    setNewInput("");
    setNewExpected("");
  };

  const deleteCustom = (id: string) => {
    const next = customCases.filter((c) => c.id !== id);
    persistCustom(next);

    if (activeCustomId === id) {
      setActiveCustomId(next[0]?.id ?? null);
    }
  };

  const renderLeftList = () => {
    if (activeTab === "sample") {
      if (!examples?.length) {
        return (
          <div className="text-xs text-muted-foreground p-3">
            No sample testcases available.
          </div>
        );
      }

      return (
        <div className="divide-y divide-border">
          {examples.map((ex, i) => {
            const selected = i === activeIndex;
            return (
              <button
                key={`sample-${i}`}
                type="button"
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "w-full text-left px-3 py-3 transition-colors",
                  selected ? "bg-muted/30" : "bg-background/40 hover:bg-muted/20"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium truncate">Example {i + 1}</div>
                  {selected && <Badge className="text-[11px]">Selected</Badge>}
                </div>
                <div className="text-xs text-muted-foreground truncate mt-1">
                  {String(ex.input || "").replace(/\s+/g, " ").slice(0, 70)}
                </div>
              </button>
            );
          })}
        </div>
      );
    }

    // custom tab
    if (!customCases.length) {
      return (
        <div className="text-xs text-muted-foreground p-3">
          No custom testcases. Add one below.
        </div>
      );
    }

    return (
      <div className="divide-y divide-border">
        {customCases.map((c) => {
          const selected = c.id === activeCustomId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCustomId(c.id)}
              className={cn(
                "w-full text-left px-3 py-3 transition-colors",
                selected ? "bg-muted/30" : "bg-background/40 hover:bg-muted/20"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium truncate">{c.name}</div>
                <div className="flex items-center gap-2">
                  {selected && <Badge className="text-[11px]">Selected</Badge>}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      deleteCustom(c.id);
                    }}
                    title="Delete testcase"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="text-xs text-muted-foreground truncate mt-1">
                {String(c.input || "").replace(/\s+/g, " ").slice(0, 70)}
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-background/40">
      {/* Top bar */}
      <div className="px-3 py-2 border-b border-border bg-muted/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "sample" ? "default" : "outline"}
            className={cn("h-8", activeTab === "sample" ? "gradient-primary text-white" : "")}
            onClick={() => setActiveTab("sample")}
          >
            Sample
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "custom" ? "default" : "outline"}
            className={cn("h-8", activeTab === "custom" ? "gradient-primary text-white" : "")}
            onClick={() => {
              setActiveTab("custom");
              if (!activeCustomId && customCases[0]?.id) setActiveCustomId(customCases[0].id);
            }}
          >
            Custom
          </Button>

          <span className="text-xs text-muted-foreground ml-2">
            {activeTab === "sample"
              ? `${examples?.length ?? 0} cases`
              : `${customCases.length} cases`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-2"
            onClick={() => onUseAsCustomInput(activeCase?.input || "")}
            disabled={!activeCase?.input}
          >
            Use in Custom Input
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-2"
            onClick={() => handleCopy(activeCase?.input || "")}
            disabled={!activeCase?.input}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy input"}
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="grid md:grid-cols-[320px_1fr] min-h-[260px]">
        {/* Left list */}
        <div className="border-r border-border">
          <ScrollArea className="h-[260px]">{renderLeftList()}</ScrollArea>
        </div>

        {/* Right details */}
        <div className="p-3 space-y-3">
          {!activeCase ? (
            <div className="text-sm text-muted-foreground">Select a testcase.</div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-medium">
                  {activeTab === "sample"
                    ? `Example ${activeIndex + 1}`
                    : activeCustom?.name || "Custom testcase"}
                </div>
                <Badge variant="secondary" className="text-[11px]">
                  {activeTab === "sample" ? "Sample" : "Custom"}
                </Badge>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Input</div>
                <pre className="rounded-lg border border-border bg-muted/20 p-3 overflow-x-auto text-xs leading-relaxed">
                  <code className="font-mono whitespace-pre-wrap">{activeCase.input}</code>
                </pre>
              </div>

              <div className="space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">
                  Expected Output
                </div>
                <pre className="rounded-lg border border-border bg-muted/20 p-3 overflow-x-auto text-xs leading-relaxed">
                  <code className="font-mono whitespace-pre-wrap">
                    {"output" in activeCase ? (activeCase as any).output : (activeCustom?.expected ?? "—")}
                  </code>
                </pre>
              </div>

              {activeTab === "sample" && (activeSample?.explanation ? (
                <div className="rounded-lg border border-border bg-muted/10 p-3">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    Explanation
                  </div>
                  <div className="text-sm text-foreground/90 whitespace-pre-wrap">
                    {activeSample.explanation}
                  </div>
                </div>
              ) : null)}
            </>
          )}
        </div>
      </div>

      {/* Add custom (only on custom tab) */}
      {activeTab === "custom" && (
        <div className="border-t border-border bg-muted/5 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Add custom testcase</div>
            <Badge variant="secondary" className="text-[11px]">
              saved locally
            </Badge>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">Name</div>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Case name (optional)"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">Expected output (optional)</div>
              <Input
                value={newExpected}
                onChange={(e) => setNewExpected(e.target.value)}
                placeholder="Expected output"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Input</div>
            <Textarea
              value={newInput}
              onChange={(e) => setNewInput(e.target.value)}
              placeholder="Paste full input here…"
              className="font-mono text-sm min-h-[110px] resize-none"
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              className="gradient-primary text-white gap-2"
              onClick={addCustom}
              disabled={!newInput.trim()}
            >
              <Plus className="w-4 h-4" />
              Add testcase
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
