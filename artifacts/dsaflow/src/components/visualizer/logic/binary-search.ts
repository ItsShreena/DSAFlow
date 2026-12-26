// Pure step-generation logic for the binary search visualizer — no React, no DOM.
// The page (`pages/binary-search-visualizer.tsx`) renders these frames; `binary-search.test.ts` verifies them.

export type SearchStatus = 'Ready' | 'Checking' | 'Narrowing' | 'Found' | 'Not found';

export type SearchFrame = {
  low: number | null;
  high: number | null;
  mid: number | null;
  foundIndex: number | null;
  status: SearchStatus;
  message: string;
};

export const INITIAL_VALUES = [3, 8, 14, 21, 27, 35, 42, 56, 63, 78, 91];
export const JAVA_SNIPPET = [
  'int binarySearch(int[] a, int target) {',
  '    int low = 0, high = a.length - 1;',
  '    while (low <= high) {',
  '        int mid = low + (high - low) / 2;',
  '        if (a[mid] == target) return mid;',
  '        if (a[mid] < target) low = mid + 1;',
  '        else high = mid - 1;',
  '    }',
  '    return -1;',
  '}',
].join('\n');

export const idleFrame = (length: number): SearchFrame => ({
  low: length ? 0 : null,
  high: length ? length - 1 : null,
  mid: null,
  foundIndex: null,
  status: 'Ready',
  message: 'Pick a target value and press Run search — the whole sorted array is still in play.',
});

export function makeBinarySearchFrames(values: number[], target: number): SearchFrame[] {
  const frames: SearchFrame[] = [idleFrame(values.length)];
  let low = 0;
  let high = values.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    frames.push({ low, high, mid, foundIndex: null, status: 'Checking', message: `Look at the middle of indexes ${low}–${high}: index ${mid} holds ${values[mid]}` });
    if (values[mid] === target) {
      frames.push({ low, high, mid, foundIndex: mid, status: 'Found', message: `${values[mid]} equals the target ${target} — found at index ${mid}` });
      return frames;
    }
    if (values[mid] < target) {
      frames.push({ low, high, mid, foundIndex: null, status: 'Narrowing', message: `${values[mid]} < ${target}, so the target can only be to the right — discard indexes ${low}–${mid}` });
      low = mid + 1;
    } else {
      frames.push({ low, high, mid, foundIndex: null, status: 'Narrowing', message: `${values[mid]} > ${target}, so the target can only be to the left — discard indexes ${mid}–${high}` });
      high = mid - 1;
    }
  }
  frames.push({ low: null, high: null, mid: null, foundIndex: null, status: 'Not found', message: `The search range is empty — ${target} is not in the array` });
  return frames;
}

export function randomSortedValues(): number[] {
  const count = 9 + Math.floor(Math.random() * 4);
  const set = new Set<number>();
  while (set.size < count) set.add(Math.floor(Math.random() * 98) + 1);
  return Array.from(set).sort((a, b) => a - b);
}
