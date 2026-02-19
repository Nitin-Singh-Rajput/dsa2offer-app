const KEY = "dsa_streak_v1";

type StreakState = {
  dailyGoal: number; // default 1
  // date => unique solved slugs that day
  solvedByDate: Record<string, string[]>;
};

function todayStr(d = new Date()): string {
  // local date YYYY-MM-DD
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return todayStr(dt);
}

function read(): StreakState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { dailyGoal: 1, solvedByDate: {} };
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return {
      dailyGoal: typeof parsed.dailyGoal === "number" ? parsed.dailyGoal : 1,
      solvedByDate: parsed.solvedByDate ?? {},
    };
  } catch {
    return { dailyGoal: 1, solvedByDate: {} };
  }
}

function write(state: StreakState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function getStreakState(): StreakState {
  return read();
}

export function setDailyGoal(goal: number) {
  const state = read();
  write({ ...state, dailyGoal: Math.max(1, Math.floor(goal || 1)) });
  window.dispatchEvent(new Event("dsa-streak-changed"));
}

export function recordSolvedToday(slug: string) {
  const state = read();
  const t = todayStr();
  const list = state.solvedByDate[t] ?? [];
  const set = new Set(list);
  set.add(slug);
  state.solvedByDate[t] = Array.from(set);
  write(state);
  window.dispatchEvent(new Event("dsa-streak-changed"));
}

export function removeSolvedToday(slug: string) {
  const state = read();
  const t = todayStr();
  const list = state.solvedByDate[t] ?? [];
  const next = list.filter((s) => s !== slug);
  state.solvedByDate[t] = next;
  write(state);
  window.dispatchEvent(new Event("dsa-streak-changed"));
}

export function getStreakInfo(now = new Date()) {
  const state = read();
  const goal = state.dailyGoal ?? 1;
  const today = todayStr(now);

  const todayCount = (state.solvedByDate[today] ?? []).length;
  const todayDone = todayCount >= goal;

  // streak ends on today if todayDone else ends on yesterday (if yesterdayDone etc.)
  let end = todayDone ? today : addDays(today, -1);

  let streak = 0;
  while (true) {
    const count = (state.solvedByDate[end] ?? []).length;
    if (count >= goal) {
      streak += 1;
      end = addDays(end, -1);
      continue;
    }
    break;
  }

  return {
    dailyGoal: goal,
    today,
    todayCount,
    todayDone,
    currentStreak: streak,
  };
}
