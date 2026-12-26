// Pure step-generation logic for the merge sort visualizer — no React, no DOM.
// The page (`pages/merge-sort-visualizer.tsx`) renders these frames; `merge-sort.test.ts` verifies them.

export type MergeStatus = 'Ready' | 'Splitting' | 'Comparing' | 'Merging' | 'Merged' | 'Done';

export type MergeFrame = {
  values: number[];
  lo: number | null;
  hi: number | null;
  mid: number | null;
  i: number | null;
  j: number | null;
  buffer: number[];
  status: MergeStatus;
  message: string;
  comparisons: number;
};

export const INITIAL_VALUES = [38, 27, 43, 3, 9, 82, 10, 27];
export const MAX_LENGTH = 10;
export const JAVA_SNIPPET = [
  'void mergeSort(int[] a, int lo, int hi) {',
  '    if (lo >= hi) return;',
  '    int mid = (lo + hi) / 2;',
  '    mergeSort(a, lo, mid);',
  '    mergeSort(a, mid + 1, hi);',
  '    merge(a, lo, mid, hi);   // combine two sorted halves',
  '}',
].join('\n');

export function makeMergeSortFrames(input: number[]): MergeFrame[] {
  const arr = [...input];
  const frames: MergeFrame[] = [];
  let comparisons = 0;
  const push = (patch: Partial<MergeFrame>) =>
    frames.push({ values: [...arr], lo: null, hi: null, mid: null, i: null, j: null, buffer: [], status: 'Ready', message: '', comparisons, ...patch });

  push({ message: 'Press Run merge sort — the array will be split in half, recursively, then merged back in order.' });

  const merge = (lo: number, mid: number, hi: number) => {
    const buffer: number[] = [];
    let i = lo;
    let j = mid + 1;
    while (i <= mid && j <= hi) {
      comparisons += 1;
      const takeLeft = arr[i] <= arr[j];
      push({ lo, hi, mid, i, j, buffer: [...buffer], status: 'Comparing', message: `Compare ${arr[i]} (left) and ${arr[j]} (right) — ${takeLeft ? `${arr[i]} is smaller or equal, so take it from the left half` : `${arr[j]} is smaller, so take it from the right half`}` });
      if (takeLeft) { buffer.push(arr[i]); i += 1; } else { buffer.push(arr[j]); j += 1; }
    }
    if (i <= mid || j <= hi) {
      const rest = i <= mid ? arr.slice(i, mid + 1) : arr.slice(j, hi + 1);
      push({ lo, hi, mid, buffer: [...buffer], status: 'Merging', message: `One half is used up — copy the remaining ${rest.join(', ')} as they are` });
      buffer.push(...rest);
    }
    buffer.forEach((value, offset) => { arr[lo + offset] = value; });
    push({ lo, hi, mid, buffer: [...buffer], status: 'Merged', message: `Indexes ${lo}–${hi} are now sorted: ${buffer.join(', ')}` });
  };

  const sort = (lo: number, hi: number) => {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    push({ lo, hi, mid, status: 'Splitting', message: `Split indexes ${lo}–${hi} into ${lo}–${mid} and ${mid + 1}–${hi}` });
    sort(lo, mid);
    sort(mid + 1, hi);
    merge(lo, mid, hi);
  };

  sort(0, arr.length - 1);
  push({ status: 'Done', message: `Sorted in ${comparisons} comparison${comparisons === 1 ? '' : 's'}: ${arr.join(', ')}` });
  return frames;
}

export function parseArrayInput(raw: string): number[] | null {
  const parts = raw.split(',').map((part) => part.trim()).filter((part) => part.length > 0);
  if (parts.length === 0) return null;
  const numbers = parts.map(Number);
  if (numbers.some((value) => !Number.isInteger(value))) return null;
  return numbers.slice(0, MAX_LENGTH);
}
