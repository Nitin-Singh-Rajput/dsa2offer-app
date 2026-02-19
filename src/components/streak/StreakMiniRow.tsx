// src/components/streak/StreakMiniRow.tsx
import type { StreakDay } from "@/hooks/useStreakHistory";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

export default function StreakMiniRow({
  days,
  quickWinHref,
}: {
  days: StreakDay[];
  quickWinHref: string | null;
}) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
        <span>Last {days.length} days</span>
        {quickWinHref ? (
          <Link to={quickWinHref} className="text-primary hover:underline">
            Quick Win
          </Link>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5">
        {days.map((d) => (
          <div key={d.key} className="flex flex-col items-center gap-1">
            <div
              className={cn(
                "h-2.5 w-6 rounded-full border border-border",
                d.done ? "bg-success/70 border-success/30" : "bg-muted"
              )}
              title={d.key}
            />
            <div className="text-[10px] text-muted-foreground">{d.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
