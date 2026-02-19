import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
    CheckCircle2,
    ChevronDown,
    Clock,
    Cpu,
    RotateCcw,
    XCircle,
} from "lucide-react";
import { useState } from "react";
import OutputDiffViewer from "./OutputDiffViewer";

export type SubmitCaseResult = {
  id: string;
  label: string;
  input: string;
  expected: string;
  output: string;
  status: "Passed" | "Failed";
};

export type SubmitVerdict =
  | "Accepted"
  | "Wrong Answer"
  | "Time Limit Exceeded"
  | "Runtime Error"
  | "Compile Error";

export type SubmitResult = {
  verdict: "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Runtime Error";
  runtimeMs?: number;
  memoryMb?: number;
  cases: SubmitCaseResult[];
};

type Props = {
  result: SubmitResult | null;
  onTryAgain?: () => void;
};

const verdictStyle: Record<string, string> = {
  Accepted: "bg-green-500/15 text-green-600 border-green-500/30",
  "Wrong Answer": "bg-red-500/15 text-red-600 border-red-500/30",
  "Time Limit Exceeded": "bg-yellow-500/15 text-yellow-700 border-yellow-500/30",
  "Runtime Error": "bg-orange-500/15 text-orange-600 border-orange-500/30",
};

export default function SubmitResultPanel({ result, onTryAgain }: Props) {
  const [open, setOpen] = useState(false);

  if (!result) {
    return (
      <div className="text-sm text-muted-foreground">
        Submit your code to see the final result.
      </div>
    );
  }

  const isAccepted = result.verdict === "Accepted";

  return (
    <div className="rounded-xl border border-border bg-background/40 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isAccepted ? (
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          ) : (
            <XCircle className="w-5 h-5 text-red-500" />
          )}

          <div>
            <div className="text-sm font-semibold">{result.verdict}</div>
            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
              {result.runtimeMs !== undefined && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {result.runtimeMs} ms
                </span>
              )}
              {result.memoryMb !== undefined && (
                <span className="flex items-center gap-1">
                  <Cpu className="w-3 h-3" />
                  {result.memoryMb} MB
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge className={cn("text-xs", verdictStyle[result.verdict])}>
            {result.verdict}
          </Badge>

          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setOpen((v) => !v)}
          >
            <ChevronDown
              className={cn(
                "w-4 h-4 transition-transform",
                open && "rotate-180"
              )}
            />
            {open ? "Hide cases" : "View cases"}
          </Button>
        </div>
      </div>

      {/* Body */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 space-y-4">
              {result.cases.map((c, i) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-border bg-muted/10 p-3 space-y-3"
                >
                  {/* Case header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        Testcase {i + 1}
                      </span>
                      <Badge
                        className={cn(
                          "text-xs",
                          c.status === "Passed"
                            ? "bg-green-500/15 text-green-600 border-green-500/30"
                            : "bg-red-500/15 text-red-600 border-red-500/30"
                        )}
                      >
                        {c.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Diff */}
                  <OutputDiffViewer
                    expected={c.expected}
                    actual={c.output}
                  />
                </div>
              ))}

              {!isAccepted && onTryAgain && (
                <div className="flex justify-end pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={onTryAgain}
                  >
                    <RotateCcw className="w-4 h-4" />
                    Try Again
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
