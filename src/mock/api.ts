// src/mock/api.ts
// ✅ Add submission delete APIs (uses your existing localStorage + seed array)
// Adds:
// - deleteSubmission(id)
// - deleteAllSubmissions()
// - deleteSubmissionsForProblem(problemIdOrSlug)

import { isSolved } from "@/lib/progress";
import { COMPANY_TAGS_BY_SLUG, DEFAULT_COMPANY_TAGS } from "./companyTags";
import {
  currentUser,
  discussPosts,
  leaderboard,
  mockTests,
  practiceSets,
  problems,
  recentActivity,
  submissions,
  topics,
} from "./data";
import type {
  Activity,
  DiscussPost,
  LeaderboardEntry,
  MockTest,
  PracticeSet,
  Problem,
  ProblemFilters,
  Submission,
  User,
} from "./types";

const delay = (ms: number = 300) => new Promise((resolve) => setTimeout(resolve, ms));

const SUBMISSIONS_STORE_KEY = "dsa2_submissions_v1";

function readStoredSubmissions(): Submission[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SUBMISSIONS_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Submission[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredSubmissions(items: Submission[]) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(SUBMISSIONS_STORE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function sortBySubmittedAtDesc(a: Submission, b: Submission) {
  const ta = new Date(a.submittedAt).getTime() || 0;
  const tb = new Date(b.submittedAt).getTime() || 0;
  return tb - ta;
}

function normalizeLanguageLabel(language: string): string {
  const v = String(language || "").toLowerCase();
  if (v === "javascript" || v === "js") return "JavaScript";
  if (v === "typescript" || v === "ts") return "TypeScript";
  if (v === "python" || v === "py") return "Python";
  if (v === "java") return "Java";
  if (v === "cpp" || v === "c++") return "C++";
  return language;
}

function mergeSubmissionsUniqueById(a: Submission[], b: Submission[]): Submission[] {
  const seen = new Set<string>();
  const merged: Submission[] = [];

  for (const s of a) {
    if (!s?.id) continue;
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    merged.push(s);
  }

  for (const s of b) {
    if (!s?.id) continue;
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    merged.push(s);
  }

  merged.sort(sortBySubmittedAtDesc);
  return merged;
}

function capSubmissions(items: Submission[], limit: number = 500) {
  if (!Array.isArray(items)) return [];
  return items.length > limit ? items.slice(0, limit) : items;
}

function pickSubmissionKey(problemIdOrSlug: string) {
  return String(problemIdOrSlug || "").trim().toLowerCase();
}

function matchesProblem(sub: Submission, key: string) {
  const pid = String(sub.problemId || "").trim().toLowerCase();
  const title = String(sub.problemTitle || "").trim().toLowerCase();
  return pid === key || title === key || pid.includes(key) || title.includes(key);
}

function removeFromSeedById(id: string) {
  const idx = submissions.findIndex((s) => s?.id === id);
  if (idx >= 0) submissions.splice(idx, 1);
}

function removeFromSeedWhere(fn: (s: Submission) => boolean) {
  for (let i = submissions.length - 1; i >= 0; i--) {
    if (fn(submissions[i])) submissions.splice(i, 1);
  }
}

export const mockApi = {
  // Auth
  async login(email: string, password: string): Promise<User | null> {
    await delay(500);
    if (email && password) return currentUser;
    return null;
  },

  async signup(email: string, username: string, password: string): Promise<User | null> {
    await delay(500);
    if (email && username && password) return { ...currentUser, email, username };
    return null;
  },

  async getCurrentUser(): Promise<User | null> {
    await delay(200);
    return currentUser;
  },

  // Problems
  async getProblems(filters?: ProblemFilters): Promise<Problem[]> {
    await delay();
    let filtered = [...problems];

    if (filters?.difficulty?.length) {
      filtered = filtered.filter((p) => filters.difficulty!.includes(p.difficulty));
    }
    if (filters?.topics?.length) {
      filtered = filtered.filter((p) => p.topics.some((t) => filters.topics!.includes(t)));
    }
    if (filters?.status?.length) {
      filtered = filtered.filter((p) => {
        const solvedNow = isSolved(p.slug);
        if (filters.status!.includes("solved") && solvedNow) return true;
        if (filters.status!.includes("unsolved") && !solvedNow) return true;
        if (filters.status!.includes("attempted") && p.status === "attempted") return true;
        return false;
      });
    }

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.topics.some((t) => t.toLowerCase().includes(search))
      );
    }

    return filtered;
  },

  async getProblem(slug: string): Promise<Problem> {
    const cleanSlug = decodeURIComponent(String(slug || ""))
      .trim()
      .replace(/^\/+|\/+$/g, "")
      .toLowerCase();

    const problem = await this._findProblemBySlug(cleanSlug);
    if (!problem) throw new Error("Problem not found");

    const companies =
      problem.companies && problem.companies.length
        ? problem.companies
        : COMPANY_TAGS_BY_SLUG[cleanSlug] ?? DEFAULT_COMPANY_TAGS;

    return { ...problem, companies };
  },

  async getTopics() {
    await delay(200);
    return topics;
  },

  // Mock Tests
  async getMockTests(): Promise<MockTest[]> {
    await delay();
    return mockTests;
  },

  async getMockTest(id: string): Promise<MockTest | null> {
    await delay();
    return mockTests.find((t) => t.id === id) || null;
  },

  async createTest(payload: Partial<MockTest>): Promise<MockTest> {
    await delay(500);
    const newTest: MockTest = {
      id: `test-${Date.now()}`,
      title: payload.title || "New Test",
      description: payload.description || "",
      duration: payload.duration || 60,
      visibility: payload.visibility || "public",
      difficulty: payload.difficulty || "Medium",
      questionCount: payload.problems?.length || 0,
      easyCount: 0,
      mediumCount: 0,
      hardCount: 0,
      topics: payload.topics || [],
      attempts: 0,
      rating: 0,
      createdBy: currentUser.username,
      createdAt: new Date().toISOString().split("T")[0],
      problems: payload.problems || [],
    };
    return newTest;
  },

  async submitTest(
    testId: string,
    answers: Record<string, string>
  ): Promise<{ score: number; breakdown: Record<string, boolean> }> {
    await delay(1000);
    const breakdown: Record<string, boolean> = {};
    Object.keys(answers).forEach((problemId) => {
      breakdown[problemId] = Math.random() > 0.3;
    });
    const correctCount = Object.values(breakdown).filter(Boolean).length;
    const score = Math.round((correctCount / Object.keys(answers).length) * 100);
    return { score, breakdown };
  },

  // Submissions (read)
  async getSubmissions(): Promise<Submission[]> {
    await delay();
    const persisted = readStoredSubmissions();
    const merged = mergeSubmissionsUniqueById(persisted, submissions);
    return merged.map((s) => ({ ...s, language: normalizeLanguageLabel(s.language) }));
  },

  async getSubmissionsForProblem(problemIdOrSlug: string): Promise<Submission[]> {
    await delay();

    const key = pickSubmissionKey(problemIdOrSlug);
    const persisted = readStoredSubmissions();
    const all = mergeSubmissionsUniqueById(persisted, submissions);

    return all
      .filter((s) => matchesProblem(s, key))
      .map((s) => ({ ...s, language: normalizeLanguageLabel(s.language) }))
      .sort(sortBySubmittedAtDesc);
  },

  async getSubmissionById(id: string): Promise<Submission | null> {
    await delay(150);
    const key = String(id || "").trim();
    if (!key) return null;
    const all = await this.getSubmissions();
    return all.find((s) => s.id === key) ?? null;
  },

  // ✅ Submissions (write)
  async submitCode(problemId: string, code: string, language: string): Promise<Submission> {
    await delay(1500);

    const statuses: Submission["status"][] = [
      "Accepted",
      "Wrong Answer",
      "Time Limit Exceeded",
      "Runtime Error",
    ];
    const status = statuses[Math.floor(Math.random() * statuses.length)];

    const created: Submission = {
      id: `sub-${Date.now()}`,
      problemId,
      problemTitle: problems.find((p) => p.id === problemId)?.title || "Unknown",
      language: normalizeLanguageLabel(language),
      status,
      runtime: status === "Accepted" ? `${Math.floor(Math.random() * 100 + 20)} ms` : "N/A",
      memory: status === "Accepted" ? `${(Math.random() * 20 + 10).toFixed(1)} MB` : "N/A",
      submittedAt: new Date().toISOString(),
      code,
    };

    submissions.unshift(created);

    const existing = readStoredSubmissions();
    const merged = mergeSubmissionsUniqueById([created, ...existing], []);
    writeStoredSubmissions(capSubmissions(merged, 500));

    return created;
  },

  // ✅ Delete one submission by id
  async deleteSubmission(id: string): Promise<{ ok: boolean }> {
    await delay(220);

    const key = String(id || "").trim();
    if (!key) return { ok: false };

    const existing = readStoredSubmissions();
    const next = existing.filter((s) => s?.id !== key);
    writeStoredSubmissions(next);

    removeFromSeedById(key);

    return { ok: true };
  },

  // ✅ Delete all submissions (global)
  async deleteAllSubmissions(): Promise<{ ok: boolean }> {
    await delay(260);

    writeStoredSubmissions([]);
    submissions.splice(0, submissions.length);

    return { ok: true };
  },

  // ✅ Delete submissions for a single problem (id or slug/title match)
  async deleteSubmissionsForProblem(problemIdOrSlug: string): Promise<{ ok: boolean; removed: number }> {
    await delay(280);

    const key = pickSubmissionKey(problemIdOrSlug);
    if (!key) return { ok: false, removed: 0 };

    const existing = readStoredSubmissions();
    const keep = existing.filter((s) => !matchesProblem(s, key));
    const removed = Math.max(0, existing.length - keep.length);

    writeStoredSubmissions(keep);

    removeFromSeedWhere((s) => matchesProblem(s, key));

    return { ok: true, removed };
  },

  // Leaderboard
  async getLeaderboard(type: "global" | "weekly" = "global"): Promise<LeaderboardEntry[]> {
    await delay();
    if (type === "weekly") {
      return leaderboard.slice(0, 5).map((entry, i) => ({
        ...entry,
        rank: i + 1,
        points: Math.floor(entry.points * 0.1),
      }));
    }
    return leaderboard;
  },

  // Practice Sets
  async getPracticeSets(): Promise<PracticeSet[]> {
    await delay();
    return practiceSets;
  },

  async getPracticeSet(id: string): Promise<PracticeSet | null> {
    await delay();
    return practiceSets.find((s) => s.id === id) || null;
  },

  // Discussion
  async getDiscussPosts(category?: string): Promise<DiscussPost[]> {
    await delay();
    if (category && category !== "All") return discussPosts.filter((p) => p.category === category);
    return discussPosts;
  },

  // Activity
  async getRecentActivity(): Promise<Activity[]> {
    await delay();
    return recentActivity;
  },

  // Stats
  async getUserStats(): Promise<{
    totalProblems: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    streak: number;
    rank: number;
    points: number;
  }> {
    await delay(200);
    return {
      totalProblems: problems.length,
      easySolved: currentUser.easySolved,
      mediumSolved: currentUser.mediumSolved,
      hardSolved: currentUser.hardSolved,
      streak: currentUser.streak,
      rank: currentUser.rank,
      points: currentUser.points,
    };
  },

  // helper
  async _findProblemBySlug(slug: string): Promise<Problem | null> {
    await delay(100);

    const cleanSlug = decodeURIComponent(String(slug || ""))
      .trim()
      .replace(/^\/+|\/+$/g, "")
      .toLowerCase();

    const hit = problems.find((p) => String(p.slug || "").trim().toLowerCase() === cleanSlug);

    return hit ?? null;
  },
};
