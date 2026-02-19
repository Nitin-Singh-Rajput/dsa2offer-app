import { recordSolvedAt } from "@/lib/progressHistory";
import { recordSolvedToday, removeSolvedToday } from "@/lib/streak";

const KEY = "dsa_progress_v1";

type ProgressState = {
  solved: string[]; // problem slugs
};

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { solved: [] };
    const parsed = JSON.parse(raw) as ProgressState;
    return { solved: Array.isArray(parsed.solved) ? parsed.solved : [] };
  } catch {
    return { solved: [] };
  }
}

function write(state: ProgressState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function getSolvedSet(): Set<string> {
  return new Set(read().solved);
}

export function isSolved(slug: string): boolean {
  return getSolvedSet().has(slug);
}

export function markSolved(slug: string): void {
  const state = read();
  const set = new Set(state.solved);
  set.add(slug);
  write({ solved: Array.from(set) });
  recordSolvedToday(slug);
  window.dispatchEvent(new Event("dsa-progress-changed"));
}

export function unmarkSolved(slug: string): void {
  const state = read();
  const set = new Set(state.solved);
  set.delete(slug);
  write({ solved: Array.from(set) });
  removeSolvedToday(slug);
  window.dispatchEvent(new Event("dsa-progress-changed"));
}

export function toggleSolved(slug: string) {
  const solved = getSolvedSet(); // your existing logic
  const nextSolvedValue = !solved.has(slug);

  if (nextSolvedValue) solved.add(slug);
  else solved.delete(slug);

  // saveSolvedSet(solved); // your existing storage write
  recordSolvedAt(slug, nextSolvedValue);

  return nextSolvedValue;
}

