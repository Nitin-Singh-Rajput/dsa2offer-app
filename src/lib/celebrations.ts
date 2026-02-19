// src/lib/celebrations.ts
const TODAY_KEY = "dsa2_celebrate_today";
const MILESTONE_KEY = "dsa2_celebrate_milestones";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function hasCelebratedToday(tag: string) {
  try {
    const raw = localStorage.getItem(TODAY_KEY);
    if (!raw) return false;
    const obj = JSON.parse(raw) as Record<string, string[]>;
    const t = todayKey();
    return Array.isArray(obj[t]) ? obj[t].includes(tag) : false;
  } catch {
    return false;
  }
}

export function markCelebratedToday(tag: string) {
  const t = todayKey();
  let obj: Record<string, string[]> = {};
  try {
    obj = JSON.parse(localStorage.getItem(TODAY_KEY) || "{}");
  } catch {
    obj = {};
  }
  const arr = Array.isArray(obj[t]) ? obj[t] : [];
  if (!arr.includes(tag)) arr.push(tag);
  obj[t] = arr;
  localStorage.setItem(TODAY_KEY, JSON.stringify(obj));
}

export function hasCelebratedMilestone(n: number) {
  try {
    const raw = localStorage.getItem(MILESTONE_KEY);
    if (!raw) return false;
    const arr = JSON.parse(raw) as number[];
    return Array.isArray(arr) ? arr.includes(n) : false;
  } catch {
    return false;
  }
}

export function markCelebratedMilestone(n: number) {
  let arr: number[] = [];
  try {
    arr = JSON.parse(localStorage.getItem(MILESTONE_KEY) || "[]");
  } catch {
    arr = [];
  }
  if (!arr.includes(n)) arr.push(n);
  localStorage.setItem(MILESTONE_KEY, JSON.stringify(arr));
}
