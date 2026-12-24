import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetProgressQueryKey,
  recordProgressRun as recordProgressRunRequest,
  useGetProgress,
  type ProgressState,
} from '@workspace/api-client-react';
const EMPTY_PROGRESS: ProgressState = { problems: {}, activity: {} };

/**
 * Database-backed replacement for the Prompt 9 localStorage hook
 * (`useProgress` in `@/hooks/use-progress`, still present/untouched for
 * reference). Returns the exact same `ProgressState` shape, so every
 * function in `@/lib/progress-selectors` works unchanged against either
 * source — only where the raw state comes from differs.
 */
export function useRemoteProgress() {
  const queryClient = useQueryClient();
  const query = useGetProgress({ query: { queryKey: getGetProgressQueryKey(), staleTime: 10_000 } });

  const recordRun = useCallback(
    async (problemId: string, passed: boolean) => {
      const next = await recordProgressRunRequest({ problemId, passed });
      queryClient.setQueryData(getGetProgressQueryKey(), next);
      return next;
    },
    [queryClient],
  );

  return {
    progress: query.data ?? EMPTY_PROGRESS,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    recordRun,
  };
}
