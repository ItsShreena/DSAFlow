import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import NotFound from '@/pages/not-found';
import { AppShell } from '@/components/app-shell';
import Login from '@/pages/login';
import Signup from '@/pages/signup';
import Dashboard from '@/pages/dashboard';
import Learn from '@/pages/learn';
import Topic from '@/pages/topic';
import Practice from '@/pages/practice';
import ProblemDetail from '@/pages/problem-detail';
import Visualize from '@/pages/visualize';
import ArrayVisualizer from '@/pages/array-visualizer';
import BinaryTreeVisualizer from '@/pages/binary-tree-visualizer';
import RecursionVisualizer from '@/pages/recursion-visualizer';
import BinarySearchVisualizer from '@/pages/binary-search-visualizer';
import TwoPointersVisualizer from '@/pages/two-pointers-visualizer';
import MergeSortVisualizer from '@/pages/merge-sort-visualizer';
import StackVisualizer from '@/pages/stack-visualizer';
import QueueVisualizer from '@/pages/queue-visualizer';
import LinkedListVisualizer from '@/pages/linked-list-visualizer';
import HeapVisualizer from '@/pages/heap-visualizer';
import TrieVisualizer from '@/pages/trie-visualizer';
import GraphVisualizer from '@/pages/graph-visualizer';
import BacktrackingVisualizer from '@/pages/backtracking-visualizer';
import Progress from '@/pages/progress';
import Profile from '@/pages/profile';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

/** Gate for every non-auth route: redirects to /login when there's no session. */
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading, sessionCheckError, retrySessionCheck } = useAuth();
  const [location, navigate] = useLocation();

  useEffect(() => {
    // Only redirect once we're sure there's genuinely no session — a
    // transient network/server error is not the same as "logged out" and
    // shouldn't silently bounce the person to the login screen.
    if (!isLoading && !user && !sessionCheckError) {
      // Remember where the person was headed so login can return them there
      // instead of always dropping back to the dashboard.
      if (location !== '/login' && location !== '/signup') {
        window.sessionStorage.setItem('dsaflow-redirect', location);
      }
      navigate('/login');
    }
  }, [isLoading, user, sessionCheckError, location, navigate]);

  if (isLoading) {
    return (
      <div className="auth-loading-screen" data-testid="status-auth-loading">
        <div className="auth-loading-spinner" />
        <span>Loading DSAFlow…</span>
      </div>
    );
  }

  if (sessionCheckError) {
    return (
      <div className="auth-loading-screen" data-testid="status-auth-error">
        <span>Couldn't reach DSAFlow: {sessionCheckError}</span>
        <button type="button" className="button-secondary" onClick={retrySessionCheck} data-testid="button-retry-session-check">
          <RotateCcw size={14} /> Try again
        </button>
      </div>
    );
  }

  if (!user) return null; // navigate() above is redirecting

  return <>{children}</>;
}

function ProtectedApp() {
  return (
    <RequireAuth>
      <AppShell>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/learn/:topicId" component={Topic} />
          <Route path="/learn" component={Learn} />
          <Route path="/practice/:problemId" component={ProblemDetail} />
          <Route path="/practice" component={Practice} />
          <Route path="/visualize/array" component={ArrayVisualizer} />
          <Route path="/visualize/binary-search" component={BinarySearchVisualizer} />
          <Route path="/visualize/two-pointers" component={TwoPointersVisualizer} />
          <Route path="/visualize/merge-sort" component={MergeSortVisualizer} />
          <Route path="/visualize/stack" component={StackVisualizer} />
          <Route path="/visualize/queue" component={QueueVisualizer} />
          <Route path="/visualize/linked-list" component={LinkedListVisualizer} />
          <Route path="/visualize/heap" component={HeapVisualizer} />
          <Route path="/visualize/trie" component={TrieVisualizer} />
          <Route path="/visualize/graph" component={GraphVisualizer} />
          <Route path="/visualize/backtracking" component={BacktrackingVisualizer} />
          <Route path="/visualize/binary-tree" component={BinaryTreeVisualizer} />
          <Route path="/visualize/recursion" component={RecursionVisualizer} />
          <Route path="/visualize" component={Visualize} />
          <Route path="/progress" component={Progress} />
          <Route path="/profile" component={Profile} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </RequireAuth>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route>{() => <ProtectedApp />}</Route>
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
