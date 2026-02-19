const KEY = "dsa2_solved_at_v1"; // slug -> ISO string

type SolvedAtMap = Record<string, string>;

function readMap(): SolvedAtMap {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as SolvedAtMap;
  } catch {
    return {};
  }
}

function writeMap(map: SolvedAtMap) {
  localStorage.setItem(KEY, JSON.stringify(map));
}

/**
 * Call this whenever a problem becomes solved/unsolved.
 */
export function recordSolvedAt(slug: string, isSolved: boolean) {
  if (!slug) return;
  const map = readMap();

  if (isSolved) {
    map[slug] = new Date().toISOString();
  } else {
    delete map[slug];
  }

  writeMap(map);
}

export function getSolvedAtMap(): SolvedAtMap {
  return readMap();
}

export function countSolvedInRange(slugs: string[], startMs: number, endMs: number) {
  const map = readMap();
  let count = 0;

  for (const slug of slugs) {
    const iso = map[slug];
    if (!iso) continue;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) continue;
    if (ms >= startMs && ms < endMs) count++;
  }

  return count;
}
