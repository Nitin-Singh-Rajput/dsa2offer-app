import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { mockApi } from '@/mock/api';
import { Difficulty, Problem, ProblemStatus, Topic } from '@/mock/types';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Circle,
  Filter,
  Search,
  SlidersHorizontal,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Problems() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulties, setSelectedDifficulties] = useState<Difficulty[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<ProblemStatus[]>([]);
  const [sortBy, setSortBy] = useState<'title' | 'difficulty' | 'acceptance'>('title');

  useEffect(() => {
    Promise.all([mockApi.getProblems(), mockApi.getTopics()]).then(
      ([problemsData, topicsData]) => {
        setProblems(problemsData);
        setTopics(topicsData);
        setIsLoading(false);
      }
    );
  }, []);

  const filteredProblems = useMemo(() => {
    let result = [...problems];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.topics.some((t) => t.toLowerCase().includes(query))
      );
    }

    // Difficulty filter
    if (selectedDifficulties.length > 0) {
      result = result.filter((p) => selectedDifficulties.includes(p.difficulty));
    }

    // Topic filter
    if (selectedTopics.length > 0) {
      result = result.filter((p) => p.topics.some((t) => selectedTopics.includes(t)));
    }

    // Status filter
    if (selectedStatuses.length > 0) {
      result = result.filter((p) => selectedStatuses.includes(p.status));
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'difficulty') {
        const order = { Easy: 1, Medium: 2, Hard: 3 };
        return order[a.difficulty] - order[b.difficulty];
      }
      if (sortBy === 'acceptance') {
        return b.acceptance - a.acceptance;
      }
      return 0;
    });

    return result;
  }, [problems, searchQuery, selectedDifficulties, selectedTopics, selectedStatuses, sortBy]);

  const toggleDifficulty = (diff: Difficulty) => {
    setSelectedDifficulties((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff]
    );
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const toggleStatus = (status: ProblemStatus) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDifficulties([]);
    setSelectedTopics([]);
    setSelectedStatuses([]);
  };

  const hasActiveFilters =
    searchQuery || selectedDifficulties.length || selectedTopics.length || selectedStatuses.length;

  const getStatusIcon = (status: ProblemStatus) => {
    switch (status) {
      case 'solved':
        return <CheckCircle2 className="w-5 h-5 text-success" />;
      case 'attempted':
        return <AlertCircle className="w-5 h-5 text-warning" />;
      default:
        return <Circle className="w-5 h-5 text-muted-foreground" />;
    }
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">Problems</h1>
        <p className="text-muted-foreground mt-1">
          Practice and master DSA with {problems.length} curated problems
        </p>
      </div>

      {/* Filters Bar */}
      <div className="glass-card p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search problems or topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Difficulty Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <SlidersHorizontal className="w-4 h-4" />
                  Difficulty
                  {selectedDifficulties.length > 0 && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                      {selectedDifficulties.length}
                    </Badge>
                  )}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Difficulty</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((diff) => (
                  <DropdownMenuCheckboxItem
                    key={diff}
                    checked={selectedDifficulties.includes(diff)}
                    onCheckedChange={() => toggleDifficulty(diff)}
                  >
                    <span className={`badge-${diff.toLowerCase()} mr-2`}>{diff}</span>
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Topics Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Filter className="w-4 h-4" />
                  Topics
                  {selectedTopics.length > 0 && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                      {selectedTopics.length}
                    </Badge>
                  )}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-64 overflow-y-auto">
                <DropdownMenuLabel>Topics</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {topics.map((topic) => (
                  <DropdownMenuCheckboxItem
                    key={topic.id}
                    checked={selectedTopics.includes(topic.id)}
                    onCheckedChange={() => toggleTopic(topic.id)}
                  >
                    <span className="mr-2">{topic.icon}</span>
                    {topic.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  Status
                  {selectedStatuses.length > 0 && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0">
                      {selectedStatuses.length}
                    </Badge>
                  )}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(['solved', 'attempted', 'unsolved'] as ProblemStatus[]).map((status) => (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={selectedStatuses.includes(status)}
                    onCheckedChange={() => toggleStatus(status)}
                  >
                    {getStatusIcon(status)}
                    <span className="ml-2 capitalize">{status}</span>
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Sort */}
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="difficulty">Difficulty</SelectItem>
                <SelectItem value="acceptance">Acceptance</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="w-4 h-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Problems Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-12 px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Difficulty
                </th>
                <th className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Topics
                </th>
                <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Acceptance
                </th>
                <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Likes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProblems.map((problem, index) => (
                <motion.tr
                  key={problem.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-4 py-4">{getStatusIcon(problem.status)}</td>
                  <td className="px-4 py-4">
                    <Link
                      to={`/problems/${problem.slug}`}
                      className="font-medium hover:text-primary transition-colors"
                    >
                      {problem.title}
                    </Link>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`badge-${problem.difficulty.toLowerCase()}`}>
                      {problem.difficulty}
                    </span>
                  </td>
                  <td className="hidden md:table-cell px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {problem.topics.slice(0, 2).map((topic) => (
                        <Badge key={topic} variant="secondary" className="text-xs">
                          {topics.find((t) => t.id === topic)?.name || topic}
                        </Badge>
                      ))}
                      {problem.topics.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{problem.topics.length - 2}
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="hidden sm:table-cell px-4 py-4 text-muted-foreground">
                    {problem.acceptance.toFixed(1)}%
                  </td>
                  <td className="hidden sm:table-cell px-4 py-4">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <ThumbsUp className="w-4 h-4" />
                      <span>{(problem.likes / 1000).toFixed(1)}k</span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredProblems.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No problems found matching your criteria.</p>
            <Button variant="link" onClick={clearFilters} className="mt-2">
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        Showing {filteredProblems.length} of {problems.length} problems
      </div>
    </motion.div>
  );
}
