// Remembers where a signed-out visitor was heading so login/signup can send
// them back there afterwards (instead of always dropping them on the dashboard).

const KEY = 'dsaflow-redirect';
type ReadableStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Only same-site, in-app paths are acceptable targets. This blocks open
 * redirects ("//evil.example", "/\\evil.example", full URLs), control
 * characters, and the auth pages themselves (which would loop).
 */
export function isSafeRedirectTarget(target: string | null | undefined): target is string {
  if (!target) return false;
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return false;
  if (/[\u0000-\u001f\u007f]/.test(target)) return false;
  const path = target.split(/[?#]/)[0];
  return path !== '/login' && path !== '/signup';
}

function defaultStorage(): ReadableStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null; // storage blocked (e.g. some privacy modes)
  }
}

export function rememberRedirectTarget(path: string, storage: ReadableStorage | null = defaultStorage()): void {
  if (!storage || !isSafeRedirectTarget(path)) return;
  try {
    storage.setItem(KEY, path);
  } catch {
    // Not being able to remember the target only means landing on the dashboard.
  }
}

/** Returns the remembered target (once) or "/" — never throws, never returns an unsafe path. */
export function takeRedirectTarget(storage: ReadableStorage | null = defaultStorage()): string {
  if (!storage) return '/';
  try {
    const target = storage.getItem(KEY);
    storage.removeItem(KEY);
    return isSafeRedirectTarget(target) ? target : '/';
  } catch {
    return '/';
  }
}
