import { useEffect, useRef, useState } from 'react';

// -----------------------------------------------------------------------
// Per-device draft saving for the practice editor. A student's code is kept in
// localStorage, keyed by user AND problem, so a refresh, an accidental
// navigation or switching problems never loses their work. Drafts live only in
// this browser — they are not sent to the server.
// -----------------------------------------------------------------------

type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** A runaway paste shouldn't fill the browser's storage quota. */
export const MAX_DRAFT_LENGTH = 50_000;
const SAVE_DELAY_MS = 400;

// Each part is URI-encoded and joined with "/" (which encoding never produces), so no pair of
// (user, problem) values can ever map to the same key.
export const draftKey = (userId: string, problemId: string) => `dsaflow.draft.v1/${encodeURIComponent(userId)}/${encodeURIComponent(problemId)}`;

function defaultStorage(): DraftStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // storage blocked
  }
}

/** The saved draft, or null if there is none (or storage is unavailable). */
export function loadDraft(userId: string, problemId: string, storage: DraftStorage | null = defaultStorage()): string | null {
  if (!storage) return null;
  try {
    const value = storage.getItem(draftKey(userId, problemId));
    return typeof value === 'string' && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Saves `code` as the draft. Code that is identical to the starter code (or empty,
 * or too large) is not worth keeping, so it clears any existing draft instead.
 */
export function saveDraft(userId: string, problemId: string, code: string, starterCode: string, storage: DraftStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    if (code === starterCode || code.length === 0 || code.length > MAX_DRAFT_LENGTH) storage.removeItem(draftKey(userId, problemId));
    else storage.setItem(draftKey(userId, problemId), code);
  } catch {
    // Quota exceeded or storage blocked: the draft simply won't persist.
  }
}

export function clearDraft(userId: string, problemId: string, storage: DraftStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(draftKey(userId, problemId));
  } catch {
    // nothing to do
  }
}

/**
 * Holds the editor's code for one problem, restoring any saved draft and saving
 * changes as the student types. Switching problem or user loads that problem's
 * own draft (or its starter code).
 */
export function useCodeDraft(userId: string | undefined, problemId: string | undefined, starterCode: string) {
  const key = userId && problemId ? draftKey(userId, problemId) : null;
  const initial = userId && problemId ? loadDraft(userId, problemId) : null;
  const [code, setCode] = useState(initial ?? starterCode);
  const [restored, setRestored] = useState(initial !== null);
  const loadedKey = useRef<string | null>(key);
  // The newest code, updated synchronously on every keystroke. The "leaving the page" handlers
  // read THIS, not the `code` state: React runs effects lazily, so a handler built from state could
  // still hold stale code (the starter!) if the student types and leaves within a frame.
  const latest = useRef({ key, code: initial ?? starterCode, starterCode });

  // New problem or user: load that problem's draft (or starter) — and don't let the
  // previous problem's code be saved under the new key during the switch.
  useEffect(() => {
    if (loadedKey.current === key) return;
    const draft = userId && problemId ? loadDraft(userId, problemId) : null;
    loadedKey.current = key;
    latest.current = { key, code: draft ?? starterCode, starterCode };
    setCode(draft ?? starterCode);
    setRestored(draft !== null);
  }, [key, userId, problemId, starterCode]);

  // Save shortly after typing stops.
  useEffect(() => {
    if (!userId || !problemId || loadedKey.current !== key) return undefined;
    const timer = window.setTimeout(() => saveDraft(userId, problemId, code, starterCode), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [code, key, userId, problemId, starterCode]);

  // Save immediately when leaving: in-app navigation / switching problem (effect cleanup), and a
  // reload or closing the tab (pagehide is the reliable signal, including on phones).
  useEffect(() => {
    if (!userId || !problemId) return undefined;
    const flush = () => {
      const newest = latest.current;
      if (newest.key === key) saveDraft(userId, problemId, newest.code, newest.starterCode);
    };
    const flushIfHidden = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushIfHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushIfHidden);
      flush();
    };
  }, [key, userId, problemId]);

  const update = (next: string) => {
    latest.current = { key, code: next, starterCode };
    setCode(next);
    if (next === starterCode) setRestored(false);
  };

  return { code, setCode: update, restored };
}
