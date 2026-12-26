import { useCallback, useSyncExternalStore } from 'react';

// -----------------------------------------------------------------------
// Which lessons a student has marked complete. Stored per user in this
// browser's localStorage (not on the server), keyed by stable lesson id so
// reordering a topic's lessons can't mis-assign progress. The UI says "saved
// on this device" wherever it shows these numbers.
// -----------------------------------------------------------------------

export type LessonProgress = Record<string, string[]>; // topic id -> completed lesson ids

const CHANGE_EVENT = 'dsaflow:lesson-progress-changed';
const MAX_TOPICS = 100;
const MAX_LESSONS_PER_TOPIC = 100;
const EMPTY: LessonProgress = Object.freeze({}) as LessonProgress;
export const lessonStorageKey = (userId: string) => `dsaflow.lessons.v1/${encodeURIComponent(userId)}`;

/** Accepts anything read from storage and returns a clean { topicId: [lessonId…] } with no duplicates. */
export function sanitizeLessonProgress(raw: unknown): LessonProgress {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: LessonProgress = {};
  for (const [topicId, value] of Object.entries(raw as Record<string, unknown>).slice(0, MAX_TOPICS)) {
    if (!Array.isArray(value)) continue;
    const ids = [...new Set(value.filter((item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 100))].slice(0, MAX_LESSONS_PER_TOPIC);
    if (ids.length) clean[topicId] = ids;
  }
  return clean;
}

/** Returns a new state with the lesson marked done / not done (never mutates the input). */
export function withLessonDone(state: LessonProgress, topicId: string, lessonId: string, done: boolean): LessonProgress {
  const current = state[topicId] ?? [];
  const next = done ? [...new Set([...current, lessonId])] : current.filter((id) => id !== lessonId);
  const copy = { ...state };
  if (next.length) copy[topicId] = next;
  else delete copy[topicId];
  return copy;
}

/** How many of the topic's CURRENT lessons are complete (stale ids from removed lessons don't count). */
export function completedLessonCount(state: LessonProgress, topicId: string, lessonIds: readonly string[]): number {
  const done = new Set(state[topicId] ?? []);
  return lessonIds.filter((id) => done.has(id)).length;
}

const cache = new Map<string, { raw: string | null; value: LessonProgress }>();

function read(userId: string | undefined): LessonProgress {
  if (!userId) return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(lessonStorageKey(userId));
  } catch {
    return EMPTY;
  }
  const cached = cache.get(userId);
  if (cached && cached.raw === raw) return cached.value;
  let value: LessonProgress = EMPTY;
  if (raw) {
    try {
      value = sanitizeLessonProgress(JSON.parse(raw));
    } catch {
      value = EMPTY;
    }
  }
  cache.set(userId, { raw, value });
  return value;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useLessonProgress(userId: string | undefined) {
  const progress = useSyncExternalStore(subscribe, () => read(userId), () => EMPTY);
  const setLessonDone = useCallback(
    (topicId: string, lessonId: string, done: boolean) => {
      if (!userId) return;
      const next = withLessonDone(read(userId), topicId, lessonId, done);
      try {
        window.localStorage.setItem(lessonStorageKey(userId), JSON.stringify(next));
      } catch {
        // Storage unavailable: the change won't persist.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId],
  );
  return { progress, setLessonDone };
}
