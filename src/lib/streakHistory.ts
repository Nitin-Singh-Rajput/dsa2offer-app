import { getSolvedAtMap } from "@/lib/progressHistory";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDayMs(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

export type DaySolve = {
  date: string;      // YYYY-MM-DD
  solvedCount: number;
  isToday: boolean;
};

export function getLastNDaysSolve(n = 7): DaySolve[] {
  const map = getSolvedAtMap();
  const now = new Date();
  const todayStart = startOfDayMs(now);

  // count solves per day bucket
  const counts = new Map<number, number>(); // dayStartMs -> count

  for (const iso of Object.values(map)) {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) continue;

    const dayStart = startOfDayMs(new Date(ms));
    counts.set(dayStart, (counts.get(dayStart) ?? 0) + 1);
  }

  const days: DaySolve[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dayStart = todayStart - i * DAY_MS;
    const d = new Date(dayStart);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");

    days.push({
      date: `${yyyy}-${mm}-${dd}`,
      solvedCount: counts.get(dayStart) ?? 0,
      isToday: dayStart === todayStart,
    });
  }

  return days;
}
