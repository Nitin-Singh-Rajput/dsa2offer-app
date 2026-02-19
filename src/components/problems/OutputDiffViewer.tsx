import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";

type Props = {
  expected: string;
  actual: string;
};

type DiffLine = {
  type: "same" | "added" | "removed";
  text: string;
};

function buildDiff(expected: string, actual: string): DiffLine[] {
  const exp = expected.split("\n");
  const act = actual.split("\n");

  const max = Math.max(exp.length, act.length);
  const diff: DiffLine[] = [];

  for (let i = 0; i < max; i++) {
    if (exp[i] === act[i]) {
      diff.push({ type: "same", text: exp[i] ?? "" });
    } else {
      if (exp[i] !== undefined) {
        diff.push({ type: "removed", text: exp[i] });
      }
      if (act[i] !== undefined) {
        diff.push({ type: "added", text: act[i] });
      }
    }
  }

  return diff;
}

export default function OutputDiffViewer({ expected, actual }: Props) {
  const [open, setOpen] = useState(true);

  const diff = useMemo(() => buildDiff(expected, actual), [expected, actual]);

  const isMatch = expected.trim() === actual.trim();

  return (
    <div className="rounded-lg border border-border bg-background/40 overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 bg-muted/20 hover:bg-muted/30 transition"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Output Comparison</span>
          {isMatch ? (
            <Badge className="bg-green-500/15 text-green-600 border-green-500/30">
              Match
            </Badge>
          ) : (
            <Badge className="bg-red-500/15 text-red-600 border-red-500/30">
              Mismatch
            </Badge>
          )}
        </div>

        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </button>

      {/* Diff */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="p-3 font-mono text-xs space-y-1 bg-black/40">
              {diff.map((line, i) => (
                <div
                  key={i}
                  className={cn(
                    "px-2 py-1 rounded flex gap-2",
                    line.type === "same" && "text-muted-foreground",
                    line.type === "added" &&
                      "bg-green-500/10 text-green-400",
                    line.type === "removed" &&
                      "bg-red-500/10 text-red-400"
                  )}
                >
                  <span className="w-4 text-right select-none">
                    {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
                  </span>
                  <span className="whitespace-pre-wrap">
                    {line.text || " "}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
