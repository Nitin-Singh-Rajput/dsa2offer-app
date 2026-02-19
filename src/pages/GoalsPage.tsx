import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useGoals } from "@/hooks/useGoals";
import {
    computeGoalProgress,
    GOAL_TEMPLATES,
    goalLabel,
    GoalType,
    suggestDailyGoal,
    suggestWeeklyGoal,
} from "@/lib/goals";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

export default function GoalsPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { goals, addGoal, toggleGoal, removeGoal, updateGoal } = useGoals();

  // v1: streak comes from user stats later; for now fallback
  const currentStreak = (user as any)?.streak ?? 0;

  const [type, setType] = useState<GoalType>("daily_solve");
  const [target, setTarget] = useState<number>(1);
  const [title, setTitle] = useState<string>("");

  const ordered = useMemo(() => goals, [goals]);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Goals</h1>
        <p className="text-muted-foreground mt-2">
          Set tiny goals. Win daily. Build streak.
        </p>
      </div>

      {/* Create */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Create goal</h3>
          <Badge variant="secondary">v1.1</Badge>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as GoalType)}
            className="h-10 rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="daily_solve">Daily solves</option>
            <option value="weekly_solve">Weekly solves (7d)</option>
            <option value="streak_target">Streak target</option>
          </select>

          <Input
            type="number"
            min={1}
            value={target}
            onChange={(e) => setTarget(Math.max(1, Number(e.target.value || 1)))}
            placeholder="Target"
          />

          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional title (e.g., 2 problems/day)"
          />

          <Button
            className="gradient-primary text-white"
            onClick={() => {
              addGoal(type, target, title.trim() ? title.trim() : undefined);
              setTitle("");
              setTarget(1);
              setType("daily_solve");
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>

        {/* Suggestions - INSIDE create card */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const t = suggestDailyGoal();
              setType("daily_solve");
              setTarget(t);
              setTitle(`Solve ${t} today`);
            }}
          >
            Suggested Daily
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const t = suggestWeeklyGoal();
              setType("weekly_solve");
              setTarget(t);
              setTitle(`Solve ${t} in 7 days`);
            }}
          >
            Suggested Weekly
          </Button>

          <span className="text-xs text-muted-foreground">
            Based on your last 7 days.
          </span>
        </div>
      </div>

      {/* Templates */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Templates</h3>
          <Badge variant="secondary">1-click</Badge>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {GOAL_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl border border-border bg-muted/20 p-4"
            >
              <div className="font-medium">{tpl.name}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {tpl.description}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {tpl.goals.map((g, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {g.type === "daily_solve"
                      ? "Daily"
                      : g.type === "weekly_solve"
                      ? "Weekly"
                      : "Streak"}
                    : {g.target}
                  </Badge>
                ))}
              </div>

              <Button
                className="mt-4 w-full gradient-primary text-white"
                onClick={() => {
                  tpl.goals.forEach((g) => addGoal(g.type, g.target, g.title));
                  toast({
                    title: "Template applied ✅",
                    description: `${tpl.goals.length} goals added`,
                  });
                }}
              >
                Apply
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="glass-card p-6">
        <h3 className="font-semibold mb-4">Your goals</h3>

        {ordered.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No goals yet. Add one above.
          </div>
        ) : (
          <div className="space-y-3">
            {ordered.map((g) => {
              const p = computeGoalProgress(g, { currentStreak });

              return (
                <div
                  key={g.id}
                  className={cn(
                    "rounded-xl border border-border p-4 bg-muted/20",
                    !g.isActive && "opacity-60"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="font-medium">
                          {g.title?.trim() ? g.title : goalLabel(g.type)}
                        </div>

                        <Badge variant="secondary" className="text-xs">
                          {g.isActive ? "Active" : "Paused"}
                        </Badge>

                        {p.completed && (
                          <Badge className="text-xs bg-success/10 text-success border border-success/20">
                            Completed
                          </Badge>
                        )}
                      </div>

                      <div className="text-xs text-muted-foreground mt-1">
                        {p.subtitle} • {p.current}/{p.target}
                      </div>

                      <Progress value={p.pct} className="mt-3 h-2" />

                      <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                        <Input
                          type="number"
                          min={1}
                          value={g.target}
                          onChange={(e) =>
                            updateGoal(g.id, {
                              target: Math.max(1, Number(e.target.value || 1)),
                            })
                          }
                        />

                        <Input
                          value={g.title ?? ""}
                          onChange={(e) =>
                            updateGoal(g.id, { title: e.target.value })
                          }
                          placeholder="Title"
                        />

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleGoal(g.id)}
                          >
                            {g.isActive ? "Pause" : "Activate"}
                          </Button>

                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => removeGoal(g.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {p.pct}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
