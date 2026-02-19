import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clock,
  Users,
  Star,
  ArrowRight,
  Building2,
  Zap,
  Trophy,
  Filter,
} from 'lucide-react';
import { mockApi } from '@/mock/api';
import { MockTest } from '@/mock/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export default function MockTests() {
  const [tests, setTests] = useState<MockTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'official' | 'community'>('all');

  useEffect(() => {
    mockApi.getMockTests().then((data) => {
      setTests(data);
      setIsLoading(false);
    });
  }, []);

  const filteredTests = tests.filter((test) => {
    if (filter === 'official') return test.createdBy === 'DSA2Offer Team';
    if (filter === 'community') return test.createdBy !== 'DSA2Offer Team';
    return true;
  });

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Mock Tests</h1>
          <p className="text-muted-foreground mt-1">
            Practice with timed tests to simulate real interview conditions
          </p>
        </div>
        <div className="flex gap-3">
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-[140px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tests</SelectItem>
              <SelectItem value="official">Official</SelectItem>
              <SelectItem value="community">Community</SelectItem>
            </SelectContent>
          </Select>
          <Button asChild className="gradient-primary text-white">
            <Link to="/create-test">
              <Zap className="w-4 h-4 mr-2" />
              Create Test
            </Link>
          </Button>
        </div>
      </motion.div>

      {/* Featured Test */}
      <motion.div variants={item}>
        <div className="relative overflow-hidden rounded-2xl gradient-hero p-8 text-white">
          <div className="absolute inset-0 bg-particles opacity-50" />
          <div className="relative z-10">
            <Badge className="bg-warning/20 text-warning border-warning/30 mb-4">
              <Trophy className="w-3 h-3 mr-1" />
              Weekly Challenge
            </Badge>
            <h2 className="text-2xl font-bold mb-2">Weekly Challenge #15</h2>
            <p className="text-white/80 mb-6 max-w-lg">
              This week's competitive programming challenge. Top performers earn bonus points!
              Compete with developers worldwide.
            </p>
            <div className="flex flex-wrap gap-6 mb-6">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-white/60" />
                <span>120 minutes</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-white/60" />
                <span>567 attempts</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-warning" />
                <span>4.8</span>
              </div>
            </div>
            <Button asChild className="bg-white text-primary hover:bg-white/90">
              <Link to="/mock-tests/test-4">
                Start Challenge
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
          <div className="absolute -bottom-10 -right-10 w-60 h-60 bg-accent/20 rounded-full blur-3xl" />
        </div>
      </motion.div>

      {/* Test Grid */}
      <motion.div variants={item}>
        <h3 className="font-semibold mb-4">Available Tests</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTests.map((test) => (
            <motion.div
              key={test.id}
              variants={item}
              className="glass-card p-6 hover-card"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex flex-wrap gap-2">
                  <span className={`badge-${test.difficulty.toLowerCase()}`}>
                    {test.difficulty}
                  </span>
                  {test.companyTags?.map((company) => (
                    <Badge key={company} variant="outline" className="gap-1">
                      <Building2 className="w-3 h-3" />
                      {company}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-warning">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-sm font-medium">{test.rating}</span>
                </div>
              </div>

              <h4 className="font-semibold text-lg mb-2">{test.title}</h4>
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {test.description}
              </p>

              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {test.duration} min
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {test.attempts.toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs px-2 py-1 rounded bg-success/10 text-success">
                  {test.easyCount} Easy
                </span>
                <span className="text-xs px-2 py-1 rounded bg-warning/10 text-warning">
                  {test.mediumCount} Medium
                </span>
                <span className="text-xs px-2 py-1 rounded bg-destructive/10 text-destructive">
                  {test.hardCount} Hard
                </span>
              </div>

              <Button asChild className="w-full" variant="outline">
                <Link to={`/mock-tests/${test.id}`}>
                  Start Test
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {filteredTests.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No tests found matching your filter.</p>
        </div>
      )}
    </motion.div>
  );
}
