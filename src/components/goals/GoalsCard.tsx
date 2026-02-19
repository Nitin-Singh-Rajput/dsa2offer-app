// src/components/goals/GoalsCard.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useGoals } from "@/hooks/useGoals";
import { computeGoalProgress, getTodaySolvedCount, goalLabel } from "@/lib/goals";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function GoalsCard({ currentStreak, weeklySolved = 0 }: { currentStreak: number; weeklySolved?: number }) {
  const { goals } = useGoals();

  const todaySolved = getTodaySolvedCount();
  const active = goals.filter((g) => g.isActive).slice(0, 3);

  return (
    <div className="glass-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold">Goals</h3>
          <p className="text-sm text-muted-foreground mt-1">Small targets → real consistency.</p>
        </div>

        <Button asChild size="sm" variant="outline">
          <Link to="/goals">
            Manage <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>
      </div>

      {active.length === 0 ? (
        <div className="mt-4 text-sm text-muted-foreground">
          No active goals. Create one in <Link to="/goals" className="text-primary hover:underline">Goals</Link>.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {active.map((g) => {
            const p = computeGoalProgress(g, { currentStreak, todaySolved, weeklySolved });

            return (
              <div key={g.id} className={cn("rounded-xl border border-border bg-muted/20 p-4")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-medium truncate">{g.title?.trim() ? g.title : goalLabel(g.type)}</div>
                      <Badge variant="secondary" className="text-xs">
                        {g.type === "daily_solve" ? "Daily" : g.type === "weekly_solve" ? "Weekly" : "Streak"}
                      </Badge>
                      {p.completed && (
                        <Badge className="text-xs bg-success/10 text-success border border-success/20">Done</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {p.subtitle} • {p.current}/{p.target}
                    </div>
                    <Progress value={p.pct} className="mt-3 h-2" />
                  </div>
                  <div className="text-xs text-muted-foreground whitespace-nowrap">{p.pct}%</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
