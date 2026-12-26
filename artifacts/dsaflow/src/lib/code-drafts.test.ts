import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DRAFT_LENGTH, clearDraft, draftKey, loadDraft, saveDraft } from '@/lib/code-drafts';

const fakeStorage = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
};
const STARTER = 'class Solution {\n  // your code\n}';

test('a saved draft is returned exactly as typed', () => {
  const storage = fakeStorage();
  saveDraft('u1', 'two-sum', 'int x = 1;\n\tint y = 2;', STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage), 'int x = 1;\n\tint y = 2;');
});

test('there is no draft until something is saved', () => {
  assert.equal(loadDraft('u1', 'two-sum', fakeStorage()), null);
});

test('drafts are isolated per problem and per user', () => {
  const storage = fakeStorage();
  saveDraft('u1', 'two-sum', 'A', STARTER, storage);
  saveDraft('u1', 'edit-distance', 'B', STARTER, storage);
  saveDraft('u2', 'two-sum', 'C', STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage), 'A');
  assert.equal(loadDraft('u1', 'edit-distance', storage), 'B');
  assert.equal(loadDraft('u2', 'two-sum', storage), 'C');
  assert.equal(loadDraft('u2', 'edit-distance', storage), null);
});

test('code identical to the starter (or empty) is not stored, and clears an older draft', () => {
  const storage = fakeStorage();
  saveDraft('u1', 'two-sum', 'my work', STARTER, storage);
  saveDraft('u1', 'two-sum', STARTER, STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage), null);
  saveDraft('u1', 'two-sum', 'my work', STARTER, storage);
  saveDraft('u1', 'two-sum', '', STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage), null);
  assert.equal(storage.data.size, 0);
});

test('an enormous paste is not stored (storage-quota protection)', () => {
  const storage = fakeStorage();
  saveDraft('u1', 'two-sum', 'x'.repeat(MAX_DRAFT_LENGTH + 1), STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage), null);
  saveDraft('u1', 'two-sum', 'x'.repeat(MAX_DRAFT_LENGTH), STARTER, storage);
  assert.equal(loadDraft('u1', 'two-sum', storage)?.length, MAX_DRAFT_LENGTH);
});

test('clearDraft removes only that draft', () => {
  const storage = fakeStorage();
  saveDraft('u1', 'a', 'A', STARTER, storage); saveDraft('u1', 'b', 'B', STARTER, storage);
  clearDraft('u1', 'a', storage);
  assert.equal(loadDraft('u1', 'a', storage), null);
  assert.equal(loadDraft('u1', 'b', storage), 'B');
});

test('distinct (user, problem) pairs always get distinct keys, even with awkward characters', () => {
  const parts = ['a', 'a.b', 'b.c', 'b', 'a/b', 'a%2Fb', '', ' ', '../x', 'ünï'];
  const keys = new Set<string>();
  let pairs = 0;
  for (const user of parts) for (const problem of parts) { keys.add(draftKey(user, problem)); pairs += 1; }
  assert.equal(keys.size, pairs, 'two different pairs produced the same key');
  assert.notEqual(draftKey('a.b', 'c'), draftKey('a', 'b.c'));
  assert.notEqual(draftKey('a/b', 'c'), draftKey('a', 'b/c'));
});

test('blocked, missing, or throwing storage never throws and just means "no draft"', () => {
  assert.equal(loadDraft('u1', 'p', null), null);
  assert.doesNotThrow(() => saveDraft('u1', 'p', 'code', STARTER, null));
  assert.doesNotThrow(() => clearDraft('u1', 'p', null));
  const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('blocked'); } };
  assert.equal(loadDraft('u1', 'p', throwing), null);
  assert.doesNotThrow(() => saveDraft('u1', 'p', 'code', STARTER, throwing));
  assert.doesNotThrow(() => clearDraft('u1', 'p', throwing));
});
