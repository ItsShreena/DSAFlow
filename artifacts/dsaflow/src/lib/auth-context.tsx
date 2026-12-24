import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ApiError,
  getCurrentUser,
  getGetCurrentUserQueryKey,
  getGetProgressQueryKey,
  logIn,
  logOut,
  signUp,
  useGetCurrentUser,
  type User,
} from '@workspace/api-client-react';
// -----------------------------------------------------------------------
// Thin context over the generated auth endpoints. Session state lives in
// react-query's cache (keyed by getGetCurrentUserQueryKey()) rather than
// component state, so every consumer of `useAuth()` stays in sync
// automatically after login/signup/logout.
// -----------------------------------------------------------------------

type AuthContextValue = {
  user: User | null;
  /** True while the initial session check (GET /auth/me) is in flight. */
  isLoading: boolean;
  /** Set when the session check failed for a reason other than "not logged in" (e.g. the server is unreachable). */
  sessionCheckError: string | null;
  retrySessionCheck: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Turns any thrown error (ApiError or otherwise) into a message safe to show a user. */
export function describeAuthError(error: unknown): string {
  if (error instanceof ApiError) {
    const data = error.data as { message?: string } | null;
    return data?.message ?? error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  // `retry: false` — a 401 here just means "not logged in", not a transient failure.
  const meQuery = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), retry: false, staleTime: 60_000 } });

  const afterAuthChange = useCallback(
    async (user: User | null) => {
      queryClient.setQueryData(getGetCurrentUserQueryKey(), { user });
      // A different (or no) user means yesterday's progress cache is invalid.
      await queryClient.invalidateQueries({ queryKey: getGetProgressQueryKey() });
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { user } = await logIn({ email, password });
      await afterAuthChange(user);
    },
    [afterAuthChange],
  );

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const { user } = await signUp({ name, email, password });
      await afterAuthChange(user);
    },
    [afterAuthChange],
  );

  const logout = useCallback(async () => {
    await logOut();
    await afterAuthChange(null);
  }, [afterAuthChange]);

  const user = meQuery.data?.user ?? null;
  // A 401 from /auth/me is the expected "logged out" response, not a failure.
  // Anything else (network down, 500, etc.) is a real failure that shouldn't
  // be silently treated as "logged out" — the person would just be bounced
  // to /login with no explanation of what actually went wrong.
  const isUnauthenticated = meQuery.error instanceof ApiError && meQuery.error.status === 401;
  const isLoading = meQuery.isLoading && !isUnauthenticated;
  const sessionCheckError = meQuery.error && !isUnauthenticated ? describeAuthError(meQuery.error) : null;
  const retrySessionCheck = useCallback(() => {
    void meQuery.refetch();
  }, [meQuery.refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, sessionCheckError, retrySessionCheck, login, signup, logout }),
    [user, isLoading, sessionCheckError, retrySessionCheck, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

/** Imperative session check, used once at startup outside of React (see main.tsx) if ever needed. */
export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const { user } = await getCurrentUser();
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
