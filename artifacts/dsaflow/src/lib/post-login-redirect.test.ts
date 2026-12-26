import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeRedirectTarget, rememberRedirectTarget, takeRedirectTarget } from '@/lib/post-login-redirect';

const fakeStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
};

test('an in-app path is remembered, returned once, then forgotten', () => {
  const storage = fakeStorage();
  rememberRedirectTarget('/practice/two-sum', storage);
  assert.equal(takeRedirectTarget(storage), '/practice/two-sum');
  assert.equal(takeRedirectTarget(storage), '/', 'a second take must not replay the target');
});

test('query strings and hashes on safe paths are preserved', () => {
  const storage = fakeStorage();
  rememberRedirectTarget('/learn/arrays?lesson=2#top', storage);
  assert.equal(takeRedirectTarget(storage), '/learn/arrays?lesson=2#top');
});

test('hostile or pointless targets all fall back to the dashboard (open-redirect guard)', () => {
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', 'javascript:alert(1)', 'practice', '', '/login', '/signup', '/login?next=/', '/signup#x', '/a\nb', '/a\u0000b']) {
    assert.equal(isSafeRedirectTarget(bad), false, JSON.stringify(bad));
    assert.equal(takeRedirectTarget(fakeStorage({ 'dsaflow-redirect': bad })), '/', JSON.stringify(bad));
  }
});

test('an unsafe path is never even stored', () => {
  const storage = fakeStorage();
  rememberRedirectTarget('//evil.example', storage);
  rememberRedirectTarget('/login', storage);
  assert.equal(storage.data.size, 0);
});

test('missing or broken storage never throws and means "go to the dashboard"', () => {
  assert.equal(takeRedirectTarget(null), '/');
  rememberRedirectTarget('/progress', null);
  const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
  assert.equal(takeRedirectTarget(throwing), '/');
  assert.doesNotThrow(() => rememberRedirectTarget('/progress', throwing));
});
