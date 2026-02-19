// src/lib/goals.ts
export type GoalType = "daily_solve" | "weekly_solve" | "streak_target";

export type Goal = {
  id: string;
  type: GoalType;
  target: number;
  title?: string;
  isActive: boolean;
  createdAt: number;
};

export const GOALS_KEY = "dsa2_goals_v1";
export const DAILY_GOAL_KEY = "dsa2_daily_goal_v1";

export function goalLabel(type: GoalType) {
  if (type === "daily_solve") return "Daily solves";
  if (type === "weekly_solve") return "Weekly solves (7d)";
  return "Streak target";
}

export function getDailyGoal(): number {
  const n = Number(localStorage.getItem(DAILY_GOAL_KEY) ?? "1");
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function setDailyGoal(n: number) {
  localStorage.setItem(DAILY_GOAL_KEY, String(Math.max(1, Math.floor(n || 1))));
}

/**
 * v1: "today solved" can be computed from your solved events if you have them.
 * For now we support a tiny counter, and you can later replace it with real history.
 */
const TODAY_SOLVED_KEY = "dsa2_today_solved_count";
const TODAY_SOLVED_DATE_KEY = "dsa2_today_solved_date";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function getTodaySolvedCount(): number {
  const t = todayKey();
  const last = localStorage.getItem(TODAY_SOLVED_DATE_KEY);
  if (last !== t) {
    localStorage.setItem(TODAY_SOLVED_DATE_KEY, t);
    localStorage.setItem(TODAY_SOLVED_KEY, "0");
    return 0;
  }
  const n = Number(localStorage.getItem(TODAY_SOLVED_KEY) ?? "0");
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function bumpTodaySolvedCount(delta = 1) {
  const t = todayKey();
  const last = localStorage.getItem(TODAY_SOLVED_DATE_KEY);
  if (last !== t) {
    localStorage.setItem(TODAY_SOLVED_DATE_KEY, t);
    localStorage.setItem(TODAY_SOLVED_KEY, "0");
  }
  const cur = getTodaySolvedCount();
  localStorage.setItem(TODAY_SOLVED_KEY, String(cur + Math.max(1, delta)));
}

export function computeGoalProgress(
  goal: Goal,
  ctx: { currentStreak: number; todaySolved?: number; weeklySolved?: number }
) {
  const target = Math.max(1, goal.target || 1);

  if (goal.type === "streak_target") {
    const current = Math.max(0, ctx.currentStreak || 0);
    const pct = Math.min(100, Math.round((current / target) * 100));
    return {
      current,
      target,
      pct,
      completed: current >= target,
      subtitle: "Current streak",
    };
  }

  if (goal.type === "weekly_solve") {
    const current = Math.max(0, ctx.weeklySolved ?? 0);
    const pct = Math.min(100, Math.round((current / target) * 100));
    return {
      current,
      target,
      pct,
      completed: current >= target,
      subtitle: "Solved in last 7 days",
    };
  }

  // daily_solve
  const current = Math.max(0, ctx.todaySolved ?? 0);
  const pct = Math.min(100, Math.round((current / target) * 100));
  return {
    current,
    target,
    pct,
    completed: current >= target,
    subtitle: "Solved today",
  };
}

export const GOAL_TEMPLATES = [
  {
    id: "starter",
    name: "Starter",
    description: "Build consistency with tiny wins.",
    goals: [
      { type: "daily_solve" as const, target: 1, title: "Solve 1 today" },
      { type: "weekly_solve" as const, target: 5, title: "Solve 5 in 7 days" },
    ],
  },
  {
    id: "interview-ready",
    name: "Interview Ready",
    description: "Faster ramp-up with measurable momentum.",
    goals: [
      { type: "daily_solve" as const, target: 2, title: "Solve 2 today" },
      { type: "weekly_solve" as const, target: 12, title: "Solve 12 in 7 days" },
      { type: "streak_target" as const, target: 14, title: "Reach 14-day streak" },
    ],
  },
];

export function suggestDailyGoal() {
  // v1 simple suggestion
  return 2;
}

export function suggestWeeklyGoal() {
  // v1 simple suggestion
  return 10;
}
