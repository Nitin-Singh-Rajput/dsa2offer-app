import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";

// Pages
import GoalsPage from "@/pages/GoalsPage";
import Dashboard from "./pages/Dashboard";
import Discuss from "./pages/Discuss";
import Leaderboard from "./pages/Leaderboard";
import Login from "./pages/Login";
import MockTests from "./pages/MockTests";
import NotFound from "./pages/NotFound";
import PatternDetailPage from "./pages/PatternDetailPage";
import Patterns from "./pages/Patterns";
import ProblemDetail from "./pages/ProblemDetail";
import Problems from "./pages/Problems";
import Resources from "./pages/Resources";
import RoadmapPage from "./pages/RoadmapPage";
import Signup from "./pages/Signup";
import SubmissionDetail from "./pages/SubmissionDetail";
import Submissions from "./pages/Submissions";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Login />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              {/* Protected routes with dashboard layout */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/problems" element={<Problems />} />
                <Route path="/problems/:slug" element={<ProblemDetail />} />
                <Route path="/mock-tests" element={<MockTests />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/submissions" element={<Submissions />} />
                <Route path="/sets" element={<Dashboard />} />
                <Route path="/create-test" element={<Dashboard />} />
                <Route path="/discuss" element={<Discuss />} />
                <Route path="/discuss/:id" element={<Discuss />} />
                <Route path="/resources" element={<Resources />} />
                <Route path="/profile" element={<Dashboard />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/patterns" element={<Patterns />} />
                <Route path="/patterns/:id" element={<PatternDetailPage />} />
                <Route path="/goals" element={<GoalsPage />} />
                <Route path="/submissions/:id" element={<SubmissionDetail />} /> 

                <Route path="*" element={<NotFound />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
