import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import OutputDiffViewer from "./OutputDiffViewer";

export type RunCaseResult = {
  id: string;
  label: string;
  input: string;
  expected: string;
  output: string;
  status: "Passed" | "Failed";
  runtimeMs?: number;
  memoryMb?: number;
};

type Props = {
  results: RunCaseResult[];
  isRunning?: boolean;
  emptyText?: string;
};

export default function RunResultsPanel({
  results,
  isRunning,
  emptyText,
}: Props) {
  if (isRunning) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        Running testcases…
      </div>
    );
  }

  if (!results.length) {
    return (
      <div className="text-sm text-muted-foreground">
        {emptyText || "No results"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((r) => (
        <div
          key={r.id}
          className="rounded-xl border border-border bg-muted/10 p-3 space-y-3"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {r.status === "Passed" ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500" />
              )}
              <span className="font-medium text-sm">{r.label}</span>
              <Badge
                className={cn(
                  "text-xs",
                  r.status === "Passed"
                    ? "bg-green-500/15 text-green-600 border-green-500/30"
                    : "bg-red-500/15 text-red-600 border-red-500/30"
                )}
              >
                {r.status}
              </Badge>
            </div>

            <div className="text-xs text-muted-foreground flex gap-3">
              {r.runtimeMs && <span>{r.runtimeMs} ms</span>}
              {r.memoryMb && <span>{r.memoryMb} MB</span>}
            </div>
          </div>

          {/* Diff Viewer */}
          <OutputDiffViewer expected={r.expected} actual={r.output} />
        </div>
      ))}
    </div>
  );
}
