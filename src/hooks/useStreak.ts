// src/hooks/useStreak.ts
import { getDailyGoal, getTodaySolvedCount } from "@/lib/goals";
import { useMemo } from "react";

const STREAK_KEY = "dsa2_streak_current_v1";

export function useStreak() {
  const dailyGoal = getDailyGoal();
  const todayCount = getTodaySolvedCount();

  const currentStreak = useMemo(() => {
    const n = Number(localStorage.getItem(STREAK_KEY) ?? "0");
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, []);

  return {
    dailyGoal,
    todayCount,
    currentStreak,
  };
}

/**
 * v1 helper: call this when a problem is marked solved (Accepted).
 * - increments today count (already in lib/goals.ts via bumpTodaySolvedCount)
 * - updates streak when dailyGoal reached
 */
export function setCurrentStreak(n: number) {
  localStorage.setItem(STREAK_KEY, String(Math.max(0, Math.floor(n || 0))));
}
