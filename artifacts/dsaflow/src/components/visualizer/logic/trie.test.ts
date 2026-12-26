import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, randomInt } from '../../../testing/seeded-random';
import { INITIAL_WORDS, MAX_WORDS, buildTrie, makeInsertFrames, makeWalkFrames, parseWord } from './trie';

const last = <T,>(items: T[]) => items[items.length - 1];
const prefixesOf = (words: string[]) => { const set = new Set(['']); words.forEach((w) => { for (let k = 1; k <= w.length; k += 1) set.add(w.slice(0, k)); }); return set; };

test('the demo trie has one node per distinct prefix and flags exactly the stored words', () => {
  const trie = buildTrie(INITIAL_WORDS, '');
  assert.equal(trie.nodes.length, prefixesOf(INITIAL_WORDS).size);
  assert.deepEqual(trie.nodes.filter((n) => n.isEnd).map((n) => n.id).sort(), [...INITIAL_WORDS].sort());
});

test('400 random sessions over a tiny alphabet match a plain Set: search, prefix search, no duplicate storage', () => {
  const rand = seededRandom(13);
  const word = () => Array.from({ length: randomInt(rand, 1, 5) }, () => 'abc'[randomInt(rand, 0, 2)]).join('');
  for (let run = 0; run < 400; run += 1) {
    let words: string[] = [];
    const reference = new Set<string>();
    for (let op = 0; op < 14; op += 1) {
      const w = word();
      const kind = randomInt(rand, 0, 2);
      if (kind === 0) {
        const end = last(makeInsertFrames(words, w));
        if (!reference.has(w) && reference.size >= MAX_WORDS) { assert.equal(end.status, 'Full'); continue; }
        if (end.finalWords) words = end.finalWords;
        reference.add(w);
        assert.equal(new Set(words).size, words.length, 'duplicate stored');
        assert.deepEqual([...words].sort(), [...reference].sort());
      } else if (kind === 1) {
        assert.equal(last(makeWalkFrames(words, w, 'search')).status === 'Found', reference.has(w));
      } else {
        assert.equal(last(makeWalkFrames(words, w, 'prefix')).status === 'Found', [...reference].some((x) => x.startsWith(w)));
      }
    }
  }
});

test('while a word is being inserted the drawn trie only grows, and always equals the set of prefixes so far', () => {
  const frames = makeInsertFrames(['car', 'cat'], 'cart');
  let previous = 0;
  for (const frame of frames) {
    const trie = buildTrie(frame.words, frame.extra);
    assert.equal(trie.nodes.length, prefixesOf([...frame.words, frame.extra].filter(Boolean)).size);
    assert.ok(trie.nodes.length >= previous);
    previous = trie.nodes.length;
  }
});

test('layout: nodes in a row never overlap, every non-root node has an existing parent, all inside the canvas', () => {
  const rand = seededRandom(21);
  for (let run = 0; run < 100; run += 1) {
    const words = Array.from({ length: randomInt(rand, 1, MAX_WORDS) }, () => Array.from({ length: randomInt(rand, 1, 6) }, () => 'abcd'[randomInt(rand, 0, 3)]).join(''));
    const trie = buildTrie(words, '');
    const ids = new Set(trie.nodes.map((n) => n.id));
    trie.nodes.forEach((n) => { if (n.parent !== null) assert.ok(ids.has(n.parent)); assert.ok(n.x >= 0 && n.x <= trie.width && n.y <= trie.height); });
    const rows = new Map<number, number[]>();
    trie.nodes.forEach((n) => rows.set(n.depth, [...(rows.get(n.depth) ?? []), n.x]));
    rows.forEach((xs) => { const s = [...xs].sort((a, b) => a - b); for (let i = 1; i < s.length; i += 1) assert.ok(s[i] - s[i - 1] >= 38); });
  }
});

test('parseWord normalises case and rejects anything that is not 1–8 letters', () => {
  assert.equal(parseWord(' Care '), 'care');
  for (const bad of ['', '   ', 'a1', 'two words', 'toolongword', 'héllo']) assert.equal(parseWord(bad), null, JSON.stringify(bad));
});
