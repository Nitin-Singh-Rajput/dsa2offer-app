import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProblemApproach } from "@/mock/types";
import { useEffect, useMemo, useState } from "react";

type Props = {
  approaches?: ProblemApproach[];
  /** Controlled selection (optional) */
  selectedId?: string | null;
  /** Controlled selection callback (optional) */
  onSelect?: (id: string) => void;
};

const levelLabel: Record<string, string> = {
  naive: "Naive",
  optimized: "Optimized",
  best: "Best",
};

export default function ApproachViewer({ approaches, selectedId, onSelect }: Props) {
  const sorted = useMemo(() => {
    const order = { naive: 0, optimized: 1, best: 2 } as const;
    return [...(approaches ?? [])].sort((a, b) => (order[a.level] ?? 9) - (order[b.level] ?? 9));
  }, [approaches]);

  const isControlled = typeof onSelect === "function";
  const [internalId, setInternalId] = useState<string | undefined>(undefined);

  // Set default selection when approaches load/change (uncontrolled mode)
  useEffect(() => {
    if (isControlled) return;
    if (!internalId && sorted[0]?.id) setInternalId(sorted[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted.length, isControlled]);

  const activeId = isControlled ? (selectedId ?? sorted[0]?.id) : (internalId ?? sorted[0]?.id);
  const active = sorted.find((a) => a.id === activeId) ?? sorted[0];

  function pick(id: string) {
    if (isControlled) onSelect?.(id);
    else setInternalId(id);
  }

  if (!sorted.length) {
    return (
      <div className="py-10 text-center">
        <div className="text-sm text-muted-foreground">Approaches coming soon for this problem.</div>
        <div className="mt-2 text-xs text-muted-foreground">
          (We’ll add Naive → Optimized → Best with interview-style steps.)
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Approach Picker */}
      <div className="flex flex-wrap gap-2">
        {sorted.map((a) => {
          const selected = a.id === active?.id;
          return (
            <Button
              key={a.id}
              type="button"
              variant={selected ? "default" : "outline"}
              size="sm"
              onClick={() => pick(a.id)}
              className={cn(selected && "gradient-primary text-white")}
            >
              {levelLabel[a.level] ?? a.level}: {a.title}
            </Button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{levelLabel[active.level] ?? active.level}</Badge>
          <Badge variant="outline">Time: {active.time}</Badge>
          <Badge variant="outline">Space: {active.space}</Badge>
        </div>
        <div className="whitespace-pre-wrap text-sm leading-relaxed">{active.idea}</div>
      </div>

      {/* Steps */}
      <div className="rounded-lg border border-border p-4">
        <div className="mb-3 font-medium">Interview Thinking (Steps)</div>
        <ol className="list-inside list-decimal space-y-2 text-sm text-muted-foreground">
          {active.steps.map((s, idx) => (
            <li key={idx} className="leading-relaxed">
              {s}
            </li>
          ))}
        </ol>
      </div>

      {/* Mistakes / Edge cases / Follow-ups */}
      <div className="grid gap-3 md:grid-cols-3">
        <InfoCard title="Common Mistakes" items={active.commonMistakes} empty="No notes yet." />
        <InfoCard title="Edge Cases" items={active.edgeCases} empty="No notes yet." />
        <InfoCard title="Follow-ups" items={active.followUps} empty="No follow-ups yet." />
      </div>
    </div>
  );
}

function InfoCard({ title, items, empty }: { title: string; items?: string[]; empty: string }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="mb-2 font-medium">{title}</div>
      {items?.length ? (
        <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
          {items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      ) : (
        <div className="text-sm text-muted-foreground">{empty}</div>
      )}
    </div>
  );
}
