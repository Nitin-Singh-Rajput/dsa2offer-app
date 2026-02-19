import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Medal,
  Flame,
  TrendingUp,
  Crown,
  ChevronUp,
  ChevronDown,
  Minus,
} from 'lucide-react';
import { mockApi } from '@/mock/api';
import { LeaderboardEntry } from '@/mock/types';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export default function Leaderboard() {
  const { user } = useAuth();
  const [globalLeaderboard, setGlobalLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      mockApi.getLeaderboard('global'),
      mockApi.getLeaderboard('weekly'),
    ]).then(([global, weekly]) => {
      setGlobalLeaderboard(global);
      setWeeklyLeaderboard(weekly);
      setIsLoading(false);
    });
  }, []);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-warning" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-muted-foreground" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-warning/70" />;
    return null;
  };

  const getRankChange = () => {
    const changes = [
      { icon: ChevronUp, class: 'text-success', value: Math.floor(Math.random() * 5) + 1 },
      { icon: ChevronDown, class: 'text-destructive', value: Math.floor(Math.random() * 3) + 1 },
      { icon: Minus, class: 'text-muted-foreground', value: 0 },
    ];
    return changes[Math.floor(Math.random() * 3)];
  };

  const LeaderboardTable = ({ entries, type }: { entries: LeaderboardEntry[]; type: 'global' | 'weekly' }) => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-muted/50">
          <tr>
            <th className="w-20 px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Rank
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              User
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Points
            </th>
            <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Problems
            </th>
            <th className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Streak
            </th>
            <th className="w-20 px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Change
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {entries.map((entry, index) => {
            const change = getRankChange();
            const isCurrentUser = entry.username === user?.username;
            
            return (
              <motion.tr
                key={entry.userId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'hover:bg-muted/30 transition-colors',
                  isCurrentUser && 'bg-primary/5'
                )}
              >
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    {getRankIcon(entry.rank) || (
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold',
                        entry.rank <= 3 ? 'bg-warning/20 text-warning' : 'text-muted-foreground'
                      )}>
                        {entry.rank}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold',
                      entry.rank === 1 ? 'bg-gradient-to-br from-warning to-warning/70' :
                      entry.rank === 2 ? 'bg-gradient-to-br from-muted-foreground to-muted' :
                      entry.rank === 3 ? 'bg-gradient-to-br from-warning/70 to-warning/50' :
                      'bg-gradient-to-br from-primary to-accent'
                    )}>
                      {entry.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className={cn('font-medium', isCurrentUser && 'text-primary')}>
                        {entry.username}
                        {isCurrentUser && ' (You)'}
                      </div>
                      {entry.rank <= 3 && (
                        <div className="text-xs text-muted-foreground">
                          Top {entry.rank === 1 ? '1st' : entry.rank === 2 ? '2nd' : '3rd'}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <span className="font-semibold">{entry.points.toLocaleString()}</span>
                  </div>
                </td>
                <td className="hidden sm:table-cell px-4 py-4 text-muted-foreground">
                  {entry.problemsSolved}
                </td>
                <td className="hidden md:table-cell px-4 py-4">
                  <div className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-warning" />
                    <span>{entry.streak}</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  {change.value > 0 ? (
                    <div className={cn('flex items-center gap-1', change.class)}>
                      <change.icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{change.value}</span>
                    </div>
                  ) : (
                    <Minus className="w-4 h-4 text-muted-foreground" />
                  )}
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">Leaderboard</h1>
        <p className="text-muted-foreground mt-1">
          See how you rank against other developers
        </p>
      </div>

      {/* Top 3 Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        {globalLeaderboard.slice(0, 3).map((entry, index) => (
          <motion.div
            key={entry.userId}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
              'glass-card p-6 text-center relative overflow-hidden',
              index === 0 && 'border-warning/50 bg-gradient-to-b from-warning/10 to-transparent',
              index === 1 && 'border-muted-foreground/30',
              index === 2 && 'border-warning/30'
            )}
          >
            <div className={cn(
              'w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl font-bold text-white',
              index === 0 ? 'bg-gradient-to-br from-warning to-warning/70' :
              index === 1 ? 'bg-gradient-to-br from-muted-foreground to-muted' :
              'bg-gradient-to-br from-warning/70 to-warning/50'
            )}>
              {entry.username.charAt(0).toUpperCase()}
            </div>
            <div className="absolute top-4 right-4">
              {getRankIcon(index + 1)}
            </div>
            <h3 className="font-bold text-lg mb-1">{entry.username}</h3>
            <p className="text-2xl font-bold text-primary mb-2">
              {entry.points.toLocaleString()}
            </p>
            <div className="flex justify-center gap-4 text-sm text-muted-foreground">
              <span>{entry.problemsSolved} solved</span>
              <span className="flex items-center gap-1">
                <Flame className="w-4 h-4 text-warning" />
                {entry.streak}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Leaderboard Tabs */}
      <Tabs defaultValue="global" className="glass-card overflow-hidden">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0">
          <TabsTrigger
            value="global"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
          >
            Global Rankings
          </TabsTrigger>
          <TabsTrigger
            value="weekly"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
          >
            Weekly Rankings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="global" className="mt-0">
          <LeaderboardTable entries={globalLeaderboard} type="global" />
        </TabsContent>

        <TabsContent value="weekly" className="mt-0">
          <LeaderboardTable entries={weeklyLeaderboard} type="weekly" />
        </TabsContent>
      </Tabs>

      {/* Your Rank */}
      {user && (
        <div className="glass-card p-6">
          <h3 className="font-semibold mb-4">Your Position</h3>
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xl font-bold text-white">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="font-medium text-lg">{user.username}</div>
              <div className="text-muted-foreground">
                Rank #{user.rank} • {user.points.toLocaleString()} points
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 justify-end mb-1">
                <Flame className="w-5 h-5 text-warning" />
                <span className="font-semibold">{user.streak} day streak</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {user.totalSolved} problems solved
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
