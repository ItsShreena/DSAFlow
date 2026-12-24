import { useSyncExternalStore } from 'react';
import { getProgressSnapshot, subscribeProgress, type ProgressState } from '@/lib/progress-store';

/** Reactive read of the progress store — re-renders whenever it changes, anywhere in the app. */
export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribeProgress, getProgressSnapshot, getProgressSnapshot);
}
