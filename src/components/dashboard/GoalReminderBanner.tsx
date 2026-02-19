// src/components/dashboard/GoalReminderBanner.tsx
import { Button } from "@/components/ui/button";
import { getDailyGoal, getTodaySolvedCount } from "@/lib/goals";
import { cn } from "@/lib/utils";
import { Flame, Zap } from "lucide-react";
import { Link } from "react-router-dom";

export default function GoalReminderBanner({
  quickWinHref,
  quickWinTitle,
  className,
}: {
  quickWinHref: string | null;
  quickWinTitle?: string;
  className?: string;
}) {
  const dailyGoal = getDailyGoal();
  const today = getTodaySolvedCount();

  if (today >= dailyGoal) return null;

  return (
    <div className={cn("glass-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4", className)}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
          <Flame className="w-5 h-5 text-warning" />
        </div>
        <div>
          <div className="font-semibold">Don’t break the chain</div>
          <div className="text-sm text-muted-foreground mt-1">
            Today: <span className="font-medium">{today}/{dailyGoal}</span> solves. One more = momentum.
          </div>
        </div>
      </div>

      {quickWinHref ? (
        <Button asChild className="gradient-primary text-white">
          <Link to={quickWinHref}>
            <Zap className="w-4 h-4 mr-2" />
            Quick Win{quickWinTitle ? `: ${quickWinTitle}` : ""}
          </Link>
        </Button>
      ) : (
        <Button asChild className="gradient-primary text-white">
          <Link to="/problems">
            <Zap className="w-4 h-4 mr-2" />
            Pick a Problem
          </Link>
        </Button>
      )}
    </div>
  );
}
