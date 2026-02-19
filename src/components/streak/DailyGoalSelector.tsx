// src/components/streak/DailyGoalSelector.tsx
import { Button } from "@/components/ui/button";
import { getDailyGoal, setDailyGoal } from "@/lib/goals";
import { Minus, Plus, Target } from "lucide-react";
import { useState } from "react";

export default function DailyGoalSelector() {
  const [goal, setGoal] = useState(() => getDailyGoal());

  const apply = (n: number) => {
    const v = Math.max(1, n);
    setGoal(v);
    setDailyGoal(v);
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2">
      <Target className="w-4 h-4 text-primary" />
      <div className="text-xs text-muted-foreground whitespace-nowrap">Daily goal</div>

      <div className="flex items-center gap-1 ml-2">
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => apply(goal - 1)}>
          <Minus className="w-4 h-4" />
        </Button>

        <div className="min-w-[28px] text-center text-sm font-medium">{goal}</div>

        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => apply(goal + 1)}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
