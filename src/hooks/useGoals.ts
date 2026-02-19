// src/hooks/useGoals.ts
import { GOALS_KEY, Goal, GoalType } from "@/lib/goals";
import { useCallback, useEffect, useMemo, useState } from "react";

function uid() {
  return `g_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function readGoals(): Goal[] {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Goal[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGoals(goals: Goal[]) {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>(() => readGoals());

  useEffect(() => {
    writeGoals(goals);
  }, [goals]);

  const addGoal = useCallback((type: GoalType, target: number, title?: string) => {
    setGoals((prev) => [
      {
        id: uid(),
        type,
        target: Math.max(1, Math.floor(target || 1)),
        title,
        isActive: true,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
  }, []);

  const toggleGoal = useCallback((id: string) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, isActive: !g.isActive } : g)));
  }, []);

  const removeGoal = useCallback((id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Pick<Goal, "target" | "title" | "isActive">>) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              ...patch,
              target: patch.target != null ? Math.max(1, Math.floor(patch.target || 1)) : g.target,
            }
          : g
      )
    );
  }, []);

  const active = useMemo(() => goals.filter((g) => g.isActive), [goals]);

  return { goals, active, addGoal, toggleGoal, removeGoal, updateGoal };
}
