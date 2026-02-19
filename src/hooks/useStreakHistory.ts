// src/hooks/useStreakHistory.ts
import { getDailyGoal, getTodaySolvedCount } from "@/lib/goals";
import { useMemo } from "react";

export type StreakDay = {
  key: string;
  done: boolean;
  label: string; // e.g. "M", "T"
};

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];

export function useStreakHistory(days = 7): StreakDay[] {
  return useMemo(() => {
    const dailyGoal = getDailyGoal();
    const todaySolved = getTodaySolvedCount();

    const out: StreakDay[] = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);

      const k = dayKey(d);
      const label = WEEKDAY[d.getDay()];

      // v1: only today is accurate
      const done = i === 0 ? todaySolved >= dailyGoal : false;

      out.push({ key: k, done, label });
    }

    return out;
  }, [days]);
}
