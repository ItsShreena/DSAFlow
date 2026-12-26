// Pure step-generation logic for the heap visualizer — no React, no DOM.
// The page (`pages/heap-visualizer.tsx`) renders these frames; `heap.test.ts` verifies them.

export type HeapOperation = 'insert' | 'extract';
export type HeapStatus = 'Ready' | 'Inserting' | 'Comparing' | 'Swapping' | 'Settled' | 'Extracting' | 'Moving' | 'Underflow' | 'Full';

export type HeapFrame = {
  values: number[]; // min-heap stored as an array: children of i are 2i+1 and 2i+2
  active: number[];
  status: HeapStatus;
  message: string;
  finalValues?: number[];
};

export const INITIAL_HEAP = [4, 9, 6, 15, 12, 8];
export const MAX_SIZE = 15;
export const OPERATION_LABELS: Record<HeapOperation, string> = { insert: 'Insert', extract: 'Extract min' };
export const JAVA_SNIPPET = [
  'void siftUp(int[] h, int i) {',
  '    while (i > 0) {',
  '        int p = (i - 1) / 2;',
  '        if (h[i] >= h[p]) break;   // heap property holds',
  '        swap(h, i, p);',
  '        i = p;',
  '    }',
  '}',
  '',
  'void siftDown(int[] h, int n, int i) {',
  '    while (true) {',
  '        int l = 2 * i + 1, r = 2 * i + 2, s = i;',
  '        if (l < n && h[l] < h[s]) s = l;',
  '        if (r < n && h[r] < h[s]) s = r;',
  '        if (s == i) break;',
  '        swap(h, i, s);',
  '        i = s;',
  '    }',
  '}',
].join('\n');

export const NODE_X_RANGE = 560;
export const nodePosition = (index: number) => {
  const level = Math.floor(Math.log2(index + 1));
  const first = 2 ** level - 1;
  const slots = 2 ** level;
  return { x: ((index - first + 0.5) / slots) * NODE_X_RANGE, y: 36 + level * 72 };
};

export const idleFrame = (values: number[]): HeapFrame => ({ values: [...values], active: [], status: 'Ready', message: 'Choose an operation to see how a min-heap keeps its smallest value at the root.' });

export function makeInsertFrames(heap: number[], value: number): HeapFrame[] {
  if (heap.length >= MAX_SIZE) return [{ ...idleFrame(heap), status: 'Full', message: `The heap already holds the maximum of ${MAX_SIZE} values in this demo.` }];
  const arr = [...heap, value];
  const frames: HeapFrame[] = [{ values: [...arr], active: [arr.length - 1], status: 'Inserting', message: `Add ${value} at the end (index ${arr.length - 1}) so the tree stays complete` }];
  let i = arr.length - 1;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    frames.push({ values: [...arr], active: [i, parent], status: 'Comparing', message: `Compare ${arr[i]} with its parent ${arr[parent]} — ${arr[i] < arr[parent] ? 'the child is smaller, so they must swap' : 'the parent is not larger, so the heap property holds'}` });
    if (arr[i] >= arr[parent]) break;
    [arr[i], arr[parent]] = [arr[parent], arr[i]];
    frames.push({ values: [...arr], active: [parent], status: 'Swapping', message: `Swapped — ${arr[parent]} moves up to index ${parent}` });
    i = parent;
  }
  frames.push({ values: [...arr], active: [i], status: 'Settled', message: `${value} has found its place — the heap property holds everywhere`, finalValues: [...arr] });
  return frames;
}

export function makeExtractFrames(heap: number[]): HeapFrame[] {
  if (heap.length === 0) return [{ ...idleFrame(heap), status: 'Underflow', message: 'The heap is empty — there is no minimum to extract.' }];
  const arr = [...heap];
  const min = arr[0];
  const frames: HeapFrame[] = [{ values: [...arr], active: [0], status: 'Extracting', message: `The minimum is always the root: ${min}` }];
  if (arr.length === 1) {
    frames.push({ values: [], active: [], status: 'Settled', message: `Removed ${min} — the heap is now empty`, finalValues: [] });
    return frames;
  }
  const last = arr[arr.length - 1];
  arr[0] = last;
  arr.pop();
  frames.push({ values: [...arr], active: [0], status: 'Moving', message: `Move the last value (${last}) to the root and shrink the heap — now fix the order by sifting it down` });
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    let smallest = i;
    if (left < arr.length && arr[left] < arr[smallest]) smallest = left;
    if (right < arr.length && arr[right] < arr[smallest]) smallest = right;
    const compared = [i, left, right].filter((index) => index < arr.length);
    if (smallest === i) {
      frames.push({ values: [...arr], active: compared, status: 'Comparing', message: `${arr[i]} is not larger than ${compared.length > 1 ? 'either child' : 'any child'} — it stays here` });
      break;
    }
    frames.push({ values: [...arr], active: compared, status: 'Comparing', message: `${arr[smallest]} is the smallest of ${compared.map((index) => arr[index]).join(', ')} — swap it with ${arr[i]}` });
    [arr[i], arr[smallest]] = [arr[smallest], arr[i]];
    frames.push({ values: [...arr], active: [smallest], status: 'Swapping', message: `Swapped — ${arr[i]} moves up to index ${i}` });
    i = smallest;
  }
  frames.push({ values: [...arr], active: [i], status: 'Settled', message: `Extracted ${min}. The heap property holds again`, finalValues: [...arr] });
  return frames;
}

export function randomHeap(): number[] {
  const count = 5 + Math.floor(Math.random() * 4);
  const arr: number[] = [];
  Array.from({ length: count }, () => Math.floor(Math.random() * 90) + 1).forEach((value) => {
    arr.push(value);
    let i = arr.length - 1;
    while (i > 0 && arr[i] < arr[Math.floor((i - 1) / 2)]) {
      const parent = Math.floor((i - 1) / 2);
      [arr[i], arr[parent]] = [arr[parent], arr[i]];
      i = parent;
    }
  });
  return arr;
}
