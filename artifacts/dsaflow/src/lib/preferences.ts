import { useCallback, useSyncExternalStore } from 'react';

// -----------------------------------------------------------------------
// Per-device display preferences, kept in localStorage and keyed by user id
// so two accounts sharing one browser don't share settings. These are
// deliberately NOT stored on the server: they only change how this device
// renders the app, and everything degrades to the defaults if storage is
// unavailable (private mode, blocked, corrupted).
// -----------------------------------------------------------------------

export type Preferences = {
  /** Denser rows on the Practice problem list. */
  compactRows: boolean;
  /** Target number of problems to solve per rolling 7 days. */
  weeklyGoal: number;
};

export const DEFAULT_PREFERENCES: Preferences = { compactRows: false, weeklyGoal: 5 };
export const WEEKLY_GOAL_RANGE = { min: 1, max: 14 } as const;

const CHANGE_EVENT = 'dsaflow:preferences-changed';
const storageKey = (userId: string) => `dsaflow.prefs.v1.${userId}`;

/** Accepts anything read from storage and returns a safe, fully-populated value. */
export function sanitizePreferences(raw: unknown): Preferences {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Preferences, unknown>>;
  const goal = Number(input.weeklyGoal);
  return {
    compactRows: input.compactRows === true,
    weeklyGoal: Number.isInteger(goal) && goal >= WEEKLY_GOAL_RANGE.min && goal <= WEEKLY_GOAL_RANGE.max ? goal : DEFAULT_PREFERENCES.weeklyGoal,
  };
}

// useSyncExternalStore needs a referentially-stable snapshot, so the parsed
// object is cached per raw string.
const cache = new Map<string, { raw: string | null; value: Preferences }>();

function readPreferences(userId: string | undefined): Preferences {
  if (!userId) return DEFAULT_PREFERENCES;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey(userId));
  } catch {
    return DEFAULT_PREFERENCES;
  }
  const cached = cache.get(userId);
  if (cached && cached.raw === raw) return cached.value;
  let value = DEFAULT_PREFERENCES;
  if (raw) {
    try {
      value = sanitizePreferences(JSON.parse(raw));
    } catch {
      value = DEFAULT_PREFERENCES;
    }
  }
  cache.set(userId, { raw, value });
  return value;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange); // other tabs
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function usePreferences(userId: string | undefined) {
  const preferences = useSyncExternalStore(
    subscribe,
    () => readPreferences(userId),
    () => DEFAULT_PREFERENCES,
  );

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      if (!userId) return;
      const next = sanitizePreferences({ ...readPreferences(userId), ...patch });
      try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
      } catch {
        // Storage unavailable: the change simply won't persist.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId],
  );

  return { preferences, update };
}
