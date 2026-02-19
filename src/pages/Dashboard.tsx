import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { mockApi } from '@/mock/api';
import { Activity, LeaderboardEntry, Problem } from '@/mock/types';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Flame,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

// ✅ ADD (dashboard extras)
import GoalReminderBanner from "@/components/dashboard/GoalReminderBanner";
import GoalsCard from "@/components/goals/GoalsCard";
import WeakAreasCard from "@/components/insights/WeakAreasCard";
import DailyGoalSelector from "@/components/streak/DailyGoalSelector";
import StreakMiniRow from "@/components/streak/StreakMiniRow";

import { DSA_ROADMAP } from "@/data/roadmap";
import { useToast } from "@/hooks/use-toast";
import { useGoals } from "@/hooks/useGoals";
import { useProgress } from "@/hooks/useProgress";
import { useStreak } from "@/hooks/useStreak";
import { useStreakHistory } from "@/hooks/useStreakHistory";
import { useWeakAreas } from "@/hooks/useWeakAreas";

import {
  hasCelebratedMilestone,
  hasCelebratedToday,
  markCelebratedMilestone,
  markCelebratedToday
} from "@/lib/celebrations";
import { getTodaySolvedCount } from "@/lib/goals";
import { countSolvedInRange } from "@/lib/progressHistory";
import { isUnlocked, patternStats } from "@/lib/roadmapProgress";

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { goals } = useGoals();
  const { solved } = useProgress();
  const weakAreas = useWeakAreas();

  // ✅ real streak hook
  const streak = useStreak();
  const streakDays = useStreakHistory(7);

  const [stats, setStats] = useState<{
    totalProblems: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    streak: number;
    rank: number;
    points: number;
  } | null>(null);

  const [recentActivity, setRecentActivity] = useState<Activity[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [recommendedProblems, setRecommendedProblems] = useState<Problem[]>([]);
  const [unsolvedProblems, setUnsolvedProblems] = useState<Problem[]>([]);
  const [lastProblemSlug, setLastProblemSlug] = useState<string | null>(null);

  const byId = useMemo(() => new Map(DSA_ROADMAP.map(p => [p.id, p])), []);

  useEffect(() => {
    setLastProblemSlug(localStorage.getItem("dsa2_last_problem_slug"));
  }, []);

  useEffect(() => {
    Promise.all([
      mockApi.getUserStats(),
      mockApi.getRecentActivity(),
      mockApi.getLeaderboard(),
      mockApi.getProblems({ status: ['unsolved'] }),
    ]).then(([statsData, activityData, leaderboardData, problemsData]) => {
      setStats(statsData);
      setRecentActivity(activityData.slice(0, 5));
      setLeaderboard(leaderboardData.slice(0, 5));

      setUnsolvedProblems(problemsData);          // ✅ full list
      setRecommendedProblems(problemsData.slice(0, 4)); // ✅ small list
    });
  }, []);

  const unsolvedBySlug = useMemo(() => {
    const m = new Map<string, { difficulty: Problem["difficulty"]; title: string }>();
    for (const p of unsolvedProblems) {
      m.set(p.slug, { difficulty: p.difficulty, title: p.title });
    }
    return m;
  }, [unsolvedProblems]);

  // ✅ Choose weakest unlocked + incomplete pattern
  const weakestUnlocked = useMemo(() => {
    for (const wa of weakAreas) {
      const pattern = byId.get(wa.id);
      if (!pattern) continue;

      const unlocked = isUnlocked(pattern, byId, solved);
      const st = patternStats(pattern, solved);

      if (unlocked && !st.completed) return pattern;
    }
    return null;
  }, [weakAreas, byId, solved]);

  // ✅ Quick Win = easiest unsolved within weakestUnlocked (Easy > Medium > Hard)
  const quickWin = useMemo(() => {
    if (!weakestUnlocked) return null;

    const unsolvedSlugs = (weakestUnlocked.problems as string[]).filter((slug) => !solved.has(slug));
    if (unsolvedSlugs.length === 0) return null;

    const rank: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 };

    let bestSlug = unsolvedSlugs[0];
    let bestRank = 999;

    for (const slug of unsolvedSlugs) {
      const meta = unsolvedBySlug.get(slug);
      const r = meta ? (rank[meta.difficulty] ?? 999) : 999;
      if (r < bestRank) {
        bestRank = r;
        bestSlug = slug;
        if (bestRank === 0) break;
      }
    }

    const title = unsolvedBySlug.get(bestSlug)?.title;
    return { slug: bestSlug, title: title ?? "Quick Win", href: `/problems/${bestSlug}` };
  }, [weakestUnlocked, solved, unsolvedBySlug]);

  const startFixingHref = useMemo(() => {
    if (!weakestUnlocked) return null;

    const firstUnsolvedSlug = (weakestUnlocked.problems as string[]).find((slug) => !solved.has(slug));
    if (!firstUnsolvedSlug) return `/patterns/${weakestUnlocked.id}`;

    return `/problems/${firstUnsolvedSlug}`;
  }, [weakestUnlocked, solved]);

  const nextProblems = useMemo(() => {
    if (!weakestUnlocked) return [];

    const slugs = (weakestUnlocked.problems as string[]).filter((slug) => !solved.has(slug)).slice(0, 3);
    return slugs.map((slug) => ({
      slug,
      title: unsolvedBySlug.get(slug)?.title ?? slug
    }));
  }, [weakestUnlocked, solved, unsolvedBySlug]);

  const weakTrend = useMemo(() => {
    if (!weakestUnlocked) return { dir: "flat" as const, delta: 0, label: "No data" };

    const slugs = weakestUnlocked.problems as string[];

    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const last7Start = now - 7 * day;
    const prev7Start = now - 14 * day;

    const last7 = countSolvedInRange(slugs, last7Start, now);
    const prev7 = countSolvedInRange(slugs, prev7Start, last7Start);
    const delta = last7 - prev7;

    if (delta > 0) return { dir: "up" as const, delta, label: `Improving (+${delta})` };
    if (delta < 0) return { dir: "down" as const, delta, label: `Slipping (${delta})` };
    return { dir: "flat" as const, delta: 0, label: "Stable (0)" };
  }, [weakestUnlocked]);

  const nextPatternHref = useMemo(() => {
    for (const p of DSA_ROADMAP) {
      const unlocked = isUnlocked(p, byId, solved);
      const st = patternStats(p, solved);
      if (unlocked && !st.completed) return `/patterns/${p.id}`;
    }
    return "/roadmap";
  }, [byId, solved]);

  // ✅ celebrations
  useEffect(() => {
    if (!stats) return;

    const daily = goals.find((g) => g.isActive && g.type === "daily_solve");
    if (daily) {
      const todaySolved = getTodaySolvedCount();
      if (todaySolved >= daily.target && !hasCelebratedToday("daily-goal")) {
        markCelebratedToday("daily-goal");
        toast({
          title: "Daily goal achieved ✅",
          description: `Solved ${todaySolved}/${daily.target} today. Keep going!`,
        });
      }
    }

    const milestones = [7, 14, 21, 30, 45, 60, 75, 100];
    const s = stats.streak ?? 0;
    if (milestones.includes(s) && !hasCelebratedMilestone(s)) {
      markCelebratedMilestone(s);
      toast({
        title: `🔥 Streak milestone: ${s} days!`,
        description: "Momentum unlocked. Don’t break the chain.",
      });
    }
  }, [stats, goals, toast]);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalSolved = stats.easySolved + stats.mediumSolved + stats.hardSolved;
  const progressPercent = Math.round((totalSolved / stats.totalProblems) * 100);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">
            Welcome back,{" "}
            <span className="inline-flex items-center gap-2">
              <span className="text-gradient">{user?.username}</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-warning/20 bg-warning/10 px-2 py-0.5 text-xs text-warning">
                <Flame className="w-3 h-3" />
                {stats.streak}d
              </span>
            </span> 
          </h1>
          <p className="text-muted-foreground mt-1">
            Keep up the great work. You're on a {streak.currentStreak}-day streak!
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="hidden md:block">
            <DailyGoalSelector />
          </div>
          <div className="text-xs text-muted-foreground md:text-sm">
            Today: <span className="font-medium">{streak.todayCount}/{streak.dailyGoal}</span>
          </div>
{true?(''):(<>
          <Button asChild variant="outline">
            <Link to={nextPatternHref}>
              <ChevronRight className="w-4 h-4 mr-2" />
              Continue Roadmap
            </Link>
          </Button>

          {lastProblemSlug && (
            <Button asChild variant="outline">
              <Link to={`/problems/${lastProblemSlug}`}>
                <ArrowRight className="w-4 h-4 mr-2" />
                Resume
              </Link>
            </Button>
          )}

          <Button asChild variant="outline">
            <Link to="/mock-tests">
              <Clock className="w-4 h-4 mr-2" />
              Continue Test
            </Link>
          </Button>
          </>)}
          <Button asChild className="gradient-primary text-white">
            <Link to="/problems">
              <Zap className="w-4 h-4 mr-2" />
              Practice Now
            </Link>
          </Button>
        </div>
      </motion.div>

      {/* ✅ Banner */}
      <GoalReminderBanner
        quickWinHref={quickWin?.href ?? null}
        quickWinTitle={quickWin?.title}
      />

      {/* Stats Grid */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Daily Streak</span>
            <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
              <Flame className="w-5 h-5 text-warning" />
            </div>
          </div>

          <div className="text-3xl font-bold">{streak.currentStreak}</div>
          <div className="text-sm text-muted-foreground">days</div>

          <StreakMiniRow days={streakDays} quickWinHref={quickWin?.href ?? null} />
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Problems Solved</span>
            <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
              <Target className="w-5 h-5 text-success" />
            </div>
          </div>
          <div className="text-3xl font-bold">{totalSolved}</div>
          <div className="text-sm text-muted-foreground">of {stats.totalProblems}</div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Global Rank</span>
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-primary" />
            </div>
          </div>
          <div className="text-3xl font-bold">#{stats.rank}</div>
          <div className="text-sm text-muted-foreground">{stats.points} pts</div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Progress</span>
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent" />
            </div>
          </div>
          <div className="text-3xl font-bold">{progressPercent}%</div>
          <Progress value={progressPercent} className="mt-2 h-2" />
        </div>
      </motion.div>

      {/* Weak Areas */}
      <motion.div variants={item}>
        <WeakAreasCard
          insights={weakAreas}
          startHref={startFixingHref}
          nextProblems={nextProblems}
          trend={weakTrend}
        />
      </motion.div>

      {/* Difficulty Breakdown */}
      <motion.div variants={item} className="glass-card p-6">
        <h3 className="font-semibold mb-4">Problems by Difficulty</h3>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="badge-easy">Easy</span>
              <span className="text-sm font-medium">{stats.easySolved}/50</span>
            </div>
            <Progress value={(stats.easySolved / 50) * 100} className="h-2 bg-easy/20 [&>div]:bg-easy" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="badge-medium">Medium</span>
              <span className="text-sm font-medium">{stats.mediumSolved}/80</span>
            </div>
            <Progress value={(stats.mediumSolved / 80) * 100} className="h-2 bg-medium/20 [&>div]:bg-medium" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="badge-hard">Hard</span>
              <span className="text-sm font-medium">{stats.hardSolved}/30</span>
            </div>
            <Progress value={(stats.hardSolved / 30) * 100} className="h-2 bg-hard/20 [&>div]:bg-hard" />
          </div>
        </div>
      </motion.div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recommended Problems */}
        <motion.div variants={item} className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recommended for You</h3>
            <Link to="/problems" className="text-sm text-primary hover:underline flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recommendedProblems.map((problem, index) => (
              <Link
                key={problem.id}
                to={`/problems/${problem.slug}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground w-6 text-sm">{index + 1}</span>
                  <div>
                    <div className="font-medium group-hover:text-primary transition-colors">
                      {problem.title}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {problem.topics.slice(0, 2).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge-${problem.difficulty.toLowerCase()}`}>
                    {problem.difficulty}
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Leaderboard Preview */}
        <motion.div variants={item} className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Top Performers</h3>
            <Link to="/leaderboard" className="text-sm text-primary hover:underline flex items-center gap-1">
              Full board <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {leaderboard.map((entry, index) => (
              <div key={entry.userId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  index === 0 ? 'bg-warning/20 text-warning' :
                  index === 1 ? 'bg-muted text-muted-foreground' :
                  index === 2 ? 'bg-warning/10 text-warning/70' :
                  'text-muted-foreground'
                }`}>
                  {entry.rank}
                </span>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <span className="text-xs font-semibold text-white">
                    {entry.username.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{entry.username}</div>
                  <div className="text-xs text-muted-foreground">{entry.points} pts</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Goals card */}
      <motion.div variants={item} className="glass-card p-0">
        <GoalsCard currentStreak={stats.streak} />
      </motion.div>

      {/* Recent Activity */}
      <motion.div variants={item} className="glass-card p-6">
        <h3 className="font-semibold mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {recentActivity.map((activity) => (
            <div key={activity.id} className="flex items-start gap-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                activity.type === 'solved' ? 'bg-success/10' :
                activity.type === 'attempted' ? 'bg-warning/10' :
                activity.type === 'streak' ? 'bg-warning/10' :
                'bg-primary/10'
              }`}>
                {activity.type === 'solved' && <CheckCircle2 className="w-4 h-4 text-success" />}
                {activity.type === 'attempted' && <Circle className="w-4 h-4 text-warning" />}
                {activity.type === 'test_completed' && <Target className="w-4 h-4 text-primary" />}
                {activity.type === 'streak' && <Flame className="w-4 h-4 text-warning" />}
              </div>
              <div className="flex-1">
                <div className="font-medium">
                  {activity.type === 'solved' && `Solved "${activity.problemTitle}"`}
                  {activity.type === 'attempted' && `Attempted "${activity.problemTitle}"`}
                  {activity.type === 'test_completed' && `Completed "${activity.testTitle}"`}
                  {activity.type === 'streak' && activity.details}
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(activity.timestamp).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {activity.details && activity.type === 'test_completed' && ` • ${activity.details}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
