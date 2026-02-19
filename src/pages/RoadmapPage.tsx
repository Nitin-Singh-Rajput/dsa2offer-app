import WeakAreasCard from "@/components/insights/WeakAreasCard";
import DailyGoalSelector from "@/components/streak/DailyGoalSelector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DSA_ROADMAP } from "@/data/roadmap";
import { useProgress } from "@/hooks/useProgress";
import { useStreak } from "@/hooks/useStreak";
import { useWeakAreas } from "@/hooks/useWeakAreas";
import { isUnlocked, patternStats } from "@/lib/roadmapProgress";
import { CheckCircle2, Lock } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

export default function RoadmapPage() {
  const { solved } = useProgress();
  const streak = useStreak();
  const insights = useWeakAreas();
  const weakAreas = useWeakAreas();
  const hrefForPattern = (id: string) => `/patterns/${id}`;

  const byId = useMemo(() => new Map(DSA_ROADMAP.map((p) => [p.id, p])), []);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">DSA Mastery Roadmap</h1>
        <p className="text-muted-foreground mt-2">
          Follow a proven path from beginner to interview-ready.
        </p>
      </div>

      <div className="rounded-xl border border-border p-4 bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
  <div>
    <div className="text-sm text-muted-foreground">Current streak</div>
    <div className="text-2xl font-bold">{streak.currentStreak} 🔥</div>
    <div className="text-xs text-muted-foreground mt-1">
      {streak.todayDone
        ? "Goal completed today ✅"
        : "Solve today to keep your streak alive"}
    </div>
  </div>

  <div className="flex items-center justify-between sm:justify-end gap-4">
    <div className="text-right">
      <div className="text-sm text-muted-foreground">Today</div>
      <div className="text-lg font-semibold">
        {streak.todayCount}/{streak.dailyGoal}
      </div>
    </div>

    <DailyGoalSelector />
  </div>
</div>

 
  <WeakAreasCard insights={weakAreas} hrefForPattern={hrefForPattern} />
 



      {(["beginner", "intermediate", "advanced"] as const).map((level) => (
        <div key={level} className="space-y-4">
          <h2 className="text-xl font-semibold capitalize">{level}</h2>

          <div className="grid md:grid-cols-2 gap-4">
            {DSA_ROADMAP.filter((p) => p.level === level).map((pattern) => {
              const stats = patternStats(pattern, solved);
              const unlocked = isUnlocked(pattern, byId, solved);
              const completed = stats.completed;

              return (
                <div
                  key={pattern.id}
                  className="rounded-xl border border-border p-4 bg-muted/20"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{pattern.title}</h3>
                    {completed ? (
                      <CheckCircle2 className="text-green-500 w-5 h-5" />
                    ) : unlocked ? (
                      <Badge>Unlocked</Badge>
                    ) : (
                      <Lock className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground mb-3">
                    {pattern.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-3">
                    <Badge variant="secondary">⏱ {pattern.estimatedTime}</Badge>
                    <Badge variant="secondary">
                      🎯 Interview weight {pattern.interviewWeight}/5
                    </Badge>
                  </div>

                  <div className="mt-3 mb-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>
                        {stats.done}/{stats.total} solved
                      </span>
                      <span>{stats.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${stats.pct}%` }}
                      />
                    </div>
                  </div>

                  <Button asChild size="sm" disabled={!unlocked}>
                    <Link to={`/patterns/${pattern.id}`}>
                      {completed
                        ? "Review Pattern"
                        : unlocked
                        ? "Continue Pattern"
                        : "Locked"}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
