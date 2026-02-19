import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type PointerName = "l" | "r" | "i" | "j" | "mid";

type Props = {
    array?: (number | string)[];
    pointers?: Partial<Record<PointerName, number>>;
    highlightRange?: { from: number; to: number };
    highlights?: number[];
    notes?: Record<string, string | number>;
    windowLabel?: string; // ✅ add
  };  

const pointerLabel: Record<PointerName, string> = {
  l: "L",
  r: "R",
  i: "i",
  j: "j",
  mid: "mid",
};

export default function ArrayVisualizer({
  array,
  pointers,
  highlightRange,
  highlights,
  notes,
  windowLabel
}: Props) {
  if (!array?.length) return null;

  const inRange = (idx: number) => {
    if (!highlightRange) return false;
    const { from, to } = highlightRange;
    return idx >= Math.min(from, to) && idx <= Math.max(from, to);
  };

  const isHighlighted = (idx: number) => !!highlights?.includes(idx);

  // group pointers per index (multiple pointers can land on same index)
  const pointersByIndex = new Map<number, PointerName[]>();
  if (pointers) {
    (Object.keys(pointers) as PointerName[]).forEach((k) => {
      const v = pointers[k];
      if (typeof v !== "number") return;
      const list = pointersByIndex.get(v) ?? [];
      list.push(k);
      pointersByIndex.set(v, list);
    });
  }

  return (
    <div className="space-y-3">
      {/* Notes row */}
      {notes && Object.keys(notes).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(notes).map(([k, v]) => (
            <div
              key={k}
              className="px-2 py-1 rounded-md border border-border bg-muted/20 text-xs"
            >
              <span className="text-muted-foreground">{k}: </span>
              <span className="font-medium">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

        {highlightRange && (
        <div className="text-xs text-muted-foreground">
            Window:{" "}
            <span className="font-medium">
            [{Math.min(highlightRange.from, highlightRange.to)}..{Math.max(highlightRange.from, highlightRange.to)}]
            </span>
            {windowLabel ? <span className="ml-2">• {windowLabel}</span> : null}
        </div>
        )}

      {/* Array strip */}
      <div className="overflow-x-auto">
        <div className="inline-flex gap-2 pb-1">
          {array.map((val, idx) => {
            const ptrs = pointersByIndex.get(idx) ?? [];
            return (
              <div key={idx} className="flex flex-col items-center min-w-[48px]">
                {/* Pointer markers */}
                <div className="h-6 flex items-center gap-1">
                  {ptrs.map((p) => (
                    <motion.div
                      key={p}
                      layout
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="px-1.5 py-0.5 rounded bg-primary/15 border border-primary/30 text-[10px] font-semibold"
                    >
                      {pointerLabel[p]}
                    </motion.div>
                  ))}
                </div>

                {/* Cell */}
                <motion.div
                  layout
                  className={cn(
                    "w-12 h-12 rounded-lg border flex items-center justify-center font-mono text-sm",
                    "bg-background",
                    inRange(idx) && "bg-primary/10 border-primary/30",
                    isHighlighted(idx) && "bg-amber-500/15 border-amber-500/40"
                  )}
                >
                  {String(val)}
                </motion.div>

                {/* Index */}
                <div className="mt-1 text-[10px] text-muted-foreground">
                  {idx}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
