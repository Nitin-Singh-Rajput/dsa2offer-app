// User types
export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  plan: 'free' | 'pro';
  role: 'user' | 'admin';
  streak: number;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  points: number;
  rank: number;
  createdAt: string;
}

// Problem types
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'solved' | 'attempted' | 'unsolved';

export interface Topic {
  id: string;
  name: string;
  icon: string;
  problemCount: number;
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  acceptance: number;
  likes: number;
  dislikes: number;
  status: ProblemStatus;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  solution?: string;
  starterCode: Record<string, string>;
  approaches?: ProblemApproach[];     // ✅ optional
  pattern?: string;                   // e.g. "Hash Map", "Two Pointers"
  companies?: string[];  
  visualSteps?: VisualStep[];

}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

// Test types
export type TestVisibility = 'public' | 'unlisted' | 'private';

export interface MockTest {
  id: string;
  title: string;
  description: string;
  duration: number; // in minutes
  visibility: TestVisibility;
  difficulty: Difficulty;
  questionCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  topics: string[];
  attempts: number;
  rating: number;
  createdBy: string;
  createdAt: string;
  problems: string[]; // problem IDs
  companyTags?: string[];
}

// Submission types
export type SubmissionStatus = 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Runtime Error' | 'Compile Error';

export interface Submission {
  id: string;
  problemId: string;
  problemTitle: string;
  language: string;
  status: SubmissionStatus;
  runtime: string;
  memory: string;
  submittedAt: string;
  code: string;
  failedCase?: {
    input: string;
    expected: string;
    output: string;
  };
  
}

// Leaderboard types
export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  avatar?: string;
  points: number;
  problemsSolved: number;
  streak: number;
}

// Practice Set types
export interface PracticeSet {
  id: string;
  title: string;
  description: string;
  problemCount: number;
  completedCount: number;
  problems: string[];
  topics: string[];
  difficulty: Difficulty;
  icon: string;
}

// Discussion types
export interface DiscussPost {
  id: string;
  title: string;
  content: string;
  category: 'General' | 'DSA Help' | 'Interview Experiences' | 'Mock Tests';
  author: string;
  authorAvatar?: string;
  upvotes: number;
  comments: number;
  createdAt: string;
}

// Activity types
export interface Activity {
  id: string;
  type: 'solved' | 'attempted' | 'test_completed' | 'streak';
  problemId?: string;
  problemTitle?: string;
  testId?: string;
  testTitle?: string;
  timestamp: string;
  details?: string;
}

// Filters
export interface ProblemFilters {
  difficulty?: Difficulty[];
  topics?: string[];
  status?: ProblemStatus[];
  search?: string;
}

// --- Add below existing interfaces ---

export type ApproachLevel = 'naive' | 'optimized' | 'best';

export interface ProblemApproach {
  id: string;
  level: ApproachLevel;
  title: string;                 // e.g. "HashMap (One Pass)"
  idea: string;                  // 2-4 lines: interview explanation
  steps: string[];               // step-by-step reasoning
  time: string;                  // "O(n)"
  space: string;                 // "O(n)"
  code?: Record<string, string>; // optional per language
  commonMistakes?: string[];
  edgeCases?: string[];
  followUps?: string[];
  visualSteps?: VisualStep[];   // ✅ add this
}

export type VisualKind = 'text' | 'state';

export interface VisualStep {
  id: string;
  kind: VisualKind;
  title?: string;
  text: string;

  // optional state payload for visual cards (v1)
  state?: Record<string, any>;
}

export type PointerName = 'l' | 'r' | 'i' | 'j' | 'mid';

export interface ArrayVisualState {
  array?: number[] | string[];
  pointers?: Partial<Record<PointerName, number>>; // { l:0, r:3 }
  highlightRange?: { from: number; to: number };  // inclusive
  highlights?: number[];                          // indices to highlight
  notes?: Record<string, string | number>;        // sum, best, count, etc.
}

 
