import ArrayVisualizer from "@/components/problems/ArrayVisualizer";
import FrequencyMap from "@/components/problems/FrequencyMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VisualStep } from "@/mock/types";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  steps?: VisualStep[];
  autoPlayMs?: number; // optional: default 1200
};

export default function VisualizerPlayer({ steps, autoPlayMs = 1200 }: Props) {
  const list = useMemo(() => steps ?? [], [steps]);
  const [idx, setIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Keep idx in bounds when steps change
  useEffect(() => {
    setIdx((v) => {
      if (!list.length) return 0;
      return Math.min(v, list.length - 1);
    });
    setIsPlaying(false);
  }, [list.length]);

  const current = list[idx];

  const prev = () => setIdx((v) => Math.max(0, v - 1));
  const next = () => setIdx((v) => Math.min(list.length - 1, v + 1));

  const stop = () => {
    setIsPlaying(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = () => {
    if (!list.length) return;
    setIsPlaying(true);
  };

  // Auto-advance loop
  useEffect(() => {
    if (!isPlaying) return;

    if (idx >= list.length - 1) {
      // If already at end, stop
      stop();
      return;
    }

    timerRef.current = window.setInterval(() => {
      setIdx((v) => {
        const nextIdx = Math.min(v + 1, list.length - 1);
        return nextIdx;
      });
    }, autoPlayMs);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, autoPlayMs, list.length]);

  // Stop when we reach the last step
  useEffect(() => {
    if (!isPlaying) return;
    if (idx >= list.length - 1) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, list.length, isPlaying]);

  // Keyboard shortcuts (Space: play/pause, ←/→: prev/next)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // avoid hijacking when typing in inputs/textareas
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stop();
        prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stop();
        next();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.length]);

  // Ensure interval stops on unmount
  useEffect(() => stop, []);

  if (!list.length) {
    return (
      <div className="text-center py-10">
        <div className="text-sm text-muted-foreground">
          Visualizer steps are coming soon for this approach.
        </div>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[360px_1fr] gap-4">
      {/* Left: timeline */}
      <div className="rounded-lg border border-border p-3 bg-muted/20">
        <div className="flex items-center justify-between mb-2">
          <div className="font-medium">Steps</div>
          <Badge variant="outline" className="text-[10px]">
            {idx + 1}/{list.length}
          </Badge>
        </div>

        <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
          {list.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                stop();
                setIdx(i);
              }}
              className={cn(
                "w-full text-left rounded-md border px-3 py-2 text-sm transition",
                i === idx
                  ? "border-primary bg-primary/10"
                  : "border-border hover:bg-muted/40"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">Step {i + 1}</span>
                <Badge variant="outline" className="text-[10px]">
                  {s.kind}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {s.text}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: stage */}
      <div className="rounded-lg border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="font-medium">
            {current.title ?? `Step ${idx + 1}`}
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                stop();
                setIdx(0);
              }}
              disabled={idx === 0}
              title="First"
            >
              <SkipBack className="w-4 h-4" />
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                stop();
                prev();
              }}
              disabled={idx === 0}
              title="Prev (←)"
            >
              Prev
            </Button>

            <Button
              size="sm"
              onClick={() => {
                if (isPlaying) stop();
                else start();
              }}
              className="gradient-primary text-white"
              title="Play/Pause (Space)"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 mr-2" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" /> Play
                </>
              )}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                stop();
                next();
              }}
              disabled={idx === list.length - 1}
              title="Next (→)"
            >
              Next
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                stop();
                setIdx(list.length - 1);
              }}
              disabled={idx === list.length - 1}
              title="Last"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {current.text}
            </div>

            {current.state && (
  <div className="mt-4 space-y-3">
    {current.state?.freq && (
    <FrequencyMap freq={current.state.freq} />
    )}
    {/* Visual (if state looks like ArrayVisualState) */}
    <ArrayVisualizer
  array={current.state.array}
  pointers={current.state.pointers}
  highlightRange={current.state.highlightRange}
  highlights={current.state.highlights}
  notes={current.state.notes}
  windowLabel={current.state.windowLabel}
/>


    {/* Fallback JSON (keep for debugging) */}
    <details className="rounded-lg border border-border bg-muted/20 p-3">
      <summary className="text-xs font-medium text-muted-foreground cursor-pointer">
        Debug State
      </summary>
      <pre className="text-xs overflow-auto mt-2">
        {JSON.stringify(current.state, null, 2)}
      </pre>
    </details>
  </div>
)}

          </motion.div>
        </AnimatePresence>

        <div className="mt-4 text-xs text-muted-foreground">
          Shortcuts: <span className="font-medium">Space</span> play/pause,{" "}
          <span className="font-medium">←</span>/<span className="font-medium">→</span>{" "}
          prev/next
        </div>
      </div>
    </div>
  );
}
