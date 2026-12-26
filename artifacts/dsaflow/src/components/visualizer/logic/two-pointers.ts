// Pure step-generation logic for the two pointers visualizer — no React, no DOM.
// The page (`pages/two-pointers-visualizer.tsx`) renders these frames; `two-pointers.test.ts` verifies them.

export type PointerStatus = 'Ready' | 'Comparing' | 'Moving left pointer' | 'Moving right pointer' | 'Found' | 'Not found';

export type PointerFrame = {
  left: number | null;
  right: number | null;
  foundPair: [number, number] | null;
  status: PointerStatus;
  message: string;
};

export const INITIAL_VALUES = [1, 3, 4, 6, 8, 11, 14, 17, 20];
export const JAVA_SNIPPET = [
  'int[] twoSum(int[] a, int target) { // a is sorted',
  '    int left = 0, right = a.length - 1;',
  '    while (left < right) {',
  '        int sum = a[left] + a[right];',
  '        if (sum == target) return new int[]{left, right};',
  '        if (sum < target) left++;   // need a bigger sum',
  '        else right--;               // need a smaller sum',
  '    }',
  '    return new int[]{};',
  '}',
].join('\n');

export const idleFrame = (length: number): PointerFrame => ({
  left: length > 1 ? 0 : null,
  right: length > 1 ? length - 1 : null,
  foundPair: null,
  status: 'Ready',
  message: 'Pick a target sum and press Run — one pointer starts at each end of the sorted array.',
});

export function makeTwoPointerFrames(values: number[], target: number): PointerFrame[] {
  const frames: PointerFrame[] = [idleFrame(values.length)];
  let left = 0;
  let right = values.length - 1;
  while (left < right) {
    const sum = values[left] + values[right];
    frames.push({ left, right, foundPair: null, status: 'Comparing', message: `${values[left]} + ${values[right]} = ${sum} (target ${target})` });
    if (sum === target) {
      frames.push({ left, right, foundPair: [left, right], status: 'Found', message: `${values[left]} + ${values[right]} equals ${target} — pair found at indexes ${left} and ${right}` });
      return frames;
    }
    if (sum < target) {
      frames.push({ left, right, foundPair: null, status: 'Moving left pointer', message: `${sum} is too small — move the left pointer right to try a larger value` });
      left += 1;
    } else {
      frames.push({ left, right, foundPair: null, status: 'Moving right pointer', message: `${sum} is too big — move the right pointer left to try a smaller value` });
      right -= 1;
    }
  }
  frames.push({ left: null, right: null, foundPair: null, status: 'Not found', message: `The pointers met — no two elements add up to ${target}` });
  return frames;
}

export function randomSortedValues(): number[] {
  const count = 8 + Math.floor(Math.random() * 3);
  const set = new Set<number>();
  while (set.size < count) set.add(Math.floor(Math.random() * 40) + 1);
  return Array.from(set).sort((a, b) => a - b);
}
