// Pure step-generation logic for the stack visualizer — no React, no DOM.
// The page (`pages/stack-visualizer.tsx`) renders these frames; `stack.test.ts` verifies them.

export type StackOperation = 'push' | 'pop' | 'peek';
export type StackStatus = 'Ready' | 'Pushing' | 'Pushed' | 'Popping' | 'Popped' | 'Peeking' | 'Overflow' | 'Underflow';

export type StackFrame = {
  values: number[]; // index 0 = bottom, last index = top
  activeIndex: number | null;
  status: StackStatus;
  message: string;
  finalValues?: number[];
};

export const INITIAL_STACK = [10, 25, 8];
export const MAX_SIZE = 8;
export const OPERATION_LABELS: Record<StackOperation, string> = { push: 'Push', pop: 'Pop', peek: 'Peek' };

export const idleFrame = (values: number[]): StackFrame => ({
  values: [...values],
  activeIndex: null,
  status: 'Ready',
  message: 'Choose an operation to start exploring the stack.',
});

export function makePushFrames(values: number[], value: number): StackFrame[] {
  if (values.length >= MAX_SIZE) {
    return [{ ...idleFrame(values), status: 'Overflow', message: `Stack overflow — it already holds the maximum of ${MAX_SIZE} elements.` }];
  }
  const nextValues = [...values, value];
  return [
    { ...idleFrame(values), message: `Preparing to push ${value} onto the stack` },
    { values: nextValues, activeIndex: nextValues.length - 1, status: 'Pushed', message: `Pushed ${value} — it's now the top of the stack`, finalValues: nextValues },
  ];
}

export function makePopFrames(values: number[]): StackFrame[] {
  if (values.length === 0) {
    return [{ ...idleFrame(values), status: 'Underflow', message: 'Stack underflow — there is nothing to pop.' }];
  }
  const top = values[values.length - 1];
  const nextValues = values.slice(0, -1);
  return [
    { values: [...values], activeIndex: values.length - 1, status: 'Popping', message: `Popping ${top} off the top` },
    { values: nextValues, activeIndex: null, status: 'Popped', message: `Popped ${top} — the stack shrinks by one`, finalValues: nextValues },
  ];
}

export function makePeekFrames(values: number[]): StackFrame[] {
  if (values.length === 0) {
    return [{ ...idleFrame(values), status: 'Underflow', message: 'The stack is empty — nothing to peek at.' }];
  }
  const top = values[values.length - 1];
  return [{ values: [...values], activeIndex: values.length - 1, status: 'Peeking', message: `Top of the stack is ${top} — peek never removes it` }];
}
