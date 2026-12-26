// Pure step-generation logic for the trie visualizer — no React, no DOM.
// The page (`pages/trie-visualizer.tsx`) renders these frames; `trie.test.ts` verifies them.

export type TrieOperation = 'insert' | 'search' | 'prefix';
export type TrieStatus = 'Ready' | 'Inserting' | 'Following' | 'Creating' | 'Marking' | 'Searching' | 'Found' | 'Not found' | 'Full';

export type TrieFrame = {
  words: string[]; // complete words stored so far
  extra: string; // prefix whose nodes exist but isn't a complete word yet (mid-insert)
  active: string; // prefix currently being highlighted ('' = root)
  status: TrieStatus;
  message: string;
  finalWords?: string[];
};

export type TrieNodeInfo = { id: string; char: string; depth: number; parent: string | null; isEnd: boolean; x: number; y: number };

export const INITIAL_WORDS = ['car', 'cat', 'cart', 'do', 'dog'];
export const MAX_WORDS = 10;
export const MAX_WORD_LENGTH = 8;
export const OPERATION_LABELS: Record<TrieOperation, string> = { insert: 'Insert', search: 'Search word', prefix: 'Prefix search' };
export const SLOT = 62;
export const PAD = 34;
export const ROW = 62;
export const TOP = 34;
export const JAVA_SNIPPET = [
  'class TrieNode {',
  '    TrieNode[] next = new TrieNode[26];',
  '    boolean isEnd;',
  '}',
  '',
  'void insert(TrieNode root, String w) {',
  '    TrieNode cur = root;',
  '    for (char c : w.toCharArray()) {',
  '        if (cur.next[c - \'a\'] == null)',
  '            cur.next[c - \'a\'] = new TrieNode();',
  '        cur = cur.next[c - \'a\'];',
  '    }',
  '    cur.isEnd = true;',
  '}',
].join('\n');

export function buildTrie(words: string[], extra: string): { nodes: TrieNodeInfo[]; width: number; height: number } {
  const ends = new Map<string, boolean>();
  words.forEach((word) => {
    for (let k = 1; k <= word.length; k += 1) {
      const prefix = word.slice(0, k);
      ends.set(prefix, (ends.get(prefix) ?? false) || k === word.length);
    }
  });
  for (let k = 1; k <= extra.length; k += 1) {
    const prefix = extra.slice(0, k);
    if (!ends.has(prefix)) ends.set(prefix, false);
  }
  const children = new Map<string, string[]>();
  children.set('', []);
  ends.forEach((_, prefix) => {
    const parent = prefix.slice(0, -1);
    children.set(parent, [...(children.get(parent) ?? []), prefix]);
    if (!children.has(prefix)) children.set(prefix, []);
  });
  children.forEach((list) => list.sort());
  const nodes: TrieNodeInfo[] = [];
  let leaf = 0;
  let maxDepth = 0;
  const place = (id: string): number => {
    const kids = children.get(id) ?? [];
    let x: number;
    if (kids.length === 0) {
      x = PAD + leaf * SLOT;
      leaf += 1;
    } else {
      const xs = kids.map(place);
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    const depth = id.length;
    maxDepth = Math.max(maxDepth, depth);
    nodes.push({ id, char: id === '' ? '•' : id[id.length - 1], depth, parent: id === '' ? null : id.slice(0, -1), isEnd: ends.get(id) ?? false, x, y: TOP + depth * ROW });
    return x;
  };
  place('');
  return { nodes, width: Math.max(480, leaf * SLOT + PAD), height: TOP * 2 + maxDepth * ROW };
}

export const idleFrame = (words: string[]): TrieFrame => ({ words: [...words], extra: '', active: '', status: 'Ready', message: 'Choose an operation and a word — the walk always starts at the root.' });

export function makeInsertFrames(words: string[], word: string): TrieFrame[] {
  if (!words.includes(word) && words.length >= MAX_WORDS) return [{ ...idleFrame(words), status: 'Full', message: `The trie already stores the maximum of ${MAX_WORDS} words in this demo.` }];
  const frames: TrieFrame[] = [idleFrame(words)];
  frames.push({ words, extra: '', active: '', status: 'Inserting', message: `Start at the root and walk the letters of "${word}"` });
  let extra = '';
  for (let k = 1; k <= word.length; k += 1) {
    const prefix = word.slice(0, k);
    const char = word[k - 1];
    const exists = words.some((existing) => existing.startsWith(prefix)) || prefix.length <= extra.length;
    if (exists) {
      frames.push({ words, extra, active: prefix, status: 'Following', message: `"${char}" already has a node after "${prefix.slice(0, -1) || 'root'}" — follow it` });
    } else {
      extra = prefix;
      frames.push({ words, extra, active: prefix, status: 'Creating', message: `No "${char}" child yet — create a new node for it` });
    }
  }
  if (words.includes(word)) {
    frames.push({ words, extra: '', active: word, status: 'Found', message: `"${word}" was already stored (its end-of-word flag is already set) — nothing changes` });
  } else {
    const nextWords = [...words, word];
    frames.push({ words: nextWords, extra: '', active: word, status: 'Marking', message: `Mark the last node as an end-of-word — "${word}" is now stored`, finalWords: nextWords });
  }
  return frames;
}

export function makeWalkFrames(words: string[], word: string, mode: 'search' | 'prefix'): TrieFrame[] {
  const frames: TrieFrame[] = [idleFrame(words)];
  frames.push({ words, extra: '', active: '', status: 'Searching', message: mode === 'search' ? `Look for "${word}" starting at the root` : `Look for the prefix "${word}" starting at the root` });
  for (let k = 1; k <= word.length; k += 1) {
    const prefix = word.slice(0, k);
    const char = word[k - 1];
    if (!words.some((existing) => existing.startsWith(prefix))) {
      frames.push({ words, extra: '', active: prefix.slice(0, -1), status: 'Not found', message: `There is no "${char}" child after "${prefix.slice(0, -1) || 'root'}" — ${mode === 'search' ? `"${word}" is not in the trie` : `no stored word starts with "${word}"`}` });
      return frames;
    }
    frames.push({ words, extra: '', active: prefix, status: 'Following', message: `Found a "${char}" child — follow it` });
  }
  if (mode === 'search') {
    const stored = words.includes(word);
    frames.push({ words, extra: '', active: word, status: stored ? 'Found' : 'Not found', message: stored ? `The last node is flagged as an end-of-word — "${word}" is in the trie` : `The path exists, but its last node is not an end-of-word — "${word}" is only a prefix of other words` });
  } else {
    const matches = words.filter((existing) => existing.startsWith(word)).sort();
    frames.push({ words, extra: '', active: word, status: 'Found', message: `The prefix exists — ${matches.length} stored word${matches.length === 1 ? '' : 's'} start with "${word}": ${matches.join(', ')}` });
  }
  return frames;
}

export function parseWord(raw: string): string | null {
  const word = raw.trim().toLowerCase();
  return /^[a-z]{1,8}$/.test(word) ? word : null;
}
