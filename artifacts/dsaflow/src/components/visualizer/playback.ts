import { useCallback, useSyncExternalStore } from 'react';

// -----------------------------------------------------------------------
// Shared playback helpers for the visualizers.
// -----------------------------------------------------------------------

/**
 * Visualizers that change their data (push, insert, delete…) mark ONE frame of a
 * run as the "commit" frame — the point at which the new data takes effect.
 * Given a step, this returns the data that should be in effect at that step:
 * the data as it was when the run began (`base`) before the commit frame, and
 * the committed data from then on. Because it depends only on the step, it works
 * for stepping forward AND backward — so "Previous step" correctly un-does a push.
 *
 * `getCommit` returns undefined for frames that don't commit anything. A commit
 * value of `null` (e.g. deleting the last node of a tree) is a real commit.
 */
export function committedAtStep<F, T>(frames: readonly F[], step: number, base: T, getCommit: (frame: F) => T | undefined): T {
  const commitIndex = frames.findIndex((frame) => getCommit(frame) !== undefined);
  if (commitIndex === -1 || step < commitIndex) return base;
  return getCommit(frames[commitIndex]) as T;
}

export const SPEEDS = [0.5, 1, 1.5, 2] as const;
export type PlaybackSpeed = (typeof SPEEDS)[number];
export const DEFAULT_SPEED: PlaybackSpeed = 1;
export const SPEED_STORAGE_KEY = 'dsaflow.viz-speed.v1';

/** Anything that isn't one of the supported speeds becomes the default. */
export function sanitizeSpeed(raw: unknown): PlaybackSpeed {
  const value = typeof raw === 'string' ? Number(raw) : raw;
  return SPEEDS.find((speed) => speed === value) ?? DEFAULT_SPEED;
}

/** The delay between steps at a given speed ("2×" halves it). */
export function scaleDelay(baseMs: number, speed: number): number {
  return Math.max(60, Math.round(baseMs / sanitizeSpeed(speed)));
}

const CHANGE_EVENT = 'dsaflow:viz-speed-changed';

function readSpeed(): PlaybackSpeed {
  try {
    return sanitizeSpeed(window.localStorage.getItem(SPEED_STORAGE_KEY));
  } catch {
    return DEFAULT_SPEED;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** One playback speed shared by every visualizer and remembered on this device. */
export function useVisualizerSpeed() {
  const value = useSyncExternalStore(subscribe, readSpeed, () => DEFAULT_SPEED);
  const set = useCallback((next: number) => {
    try {
      window.localStorage.setItem(SPEED_STORAGE_KEY, String(sanitizeSpeed(next)));
    } catch {
      // Storage unavailable: the speed just won't be remembered.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const scale = useCallback((baseMs: number) => scaleDelay(baseMs, value), [value]);
  return { value, set, scale };
}
