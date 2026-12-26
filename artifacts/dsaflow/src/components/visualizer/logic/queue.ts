// Pure step-generation logic for the queue visualizer — no React, no DOM.
// The page (`pages/queue-visualizer.tsx`) renders these frames; `queue.test.ts` verifies them.

export type QueueOperation = 'enqueue' | 'dequeue' | 'peek';
export type QueueStatus = 'Ready' | 'Enqueuing' | 'Enqueued' | 'Dequeuing' | 'Dequeued' | 'Peeking' | 'Overflow' | 'Underflow';

export type QueueFrame = {
  values: number[]; // index 0 = front, last index = rear
  activeIndex: number | null;
  status: QueueStatus;
  message: string;
  finalValues?: number[];
};

export const INITIAL_QUEUE = [12, 27, 6];
export const MAX_SIZE = 8;
export const OPERATION_LABELS: Record<QueueOperation, string> = { enqueue: 'Enqueue', dequeue: 'Dequeue', peek: 'Peek Front' };

export const idleFrame = (values: number[]): QueueFrame => ({
  values: [...values],
  activeIndex: null,
  status: 'Ready',
  message: 'Choose an operation to start exploring the queue.',
});

export function makeEnqueueFrames(values: number[], value: number): QueueFrame[] {
  if (values.length >= MAX_SIZE) {
    return [{ ...idleFrame(values), status: 'Overflow', message: `Queue overflow — it already holds the maximum of ${MAX_SIZE} elements.` }];
  }
  const nextValues = [...values, value];
  return [
    { ...idleFrame(values), message: `Preparing to enqueue ${value} at the rear` },
    { values: nextValues, activeIndex: nextValues.length - 1, status: 'Enqueued', message: `Enqueued ${value} — it joins the back of the line`, finalValues: nextValues },
  ];
}

export function makeDequeueFrames(values: number[]): QueueFrame[] {
  if (values.length === 0) {
    return [{ ...idleFrame(values), status: 'Underflow', message: 'Queue underflow — there is nothing to dequeue.' }];
  }
  const front = values[0];
  const nextValues = values.slice(1);
  return [
    { values: [...values], activeIndex: 0, status: 'Dequeuing', message: `Dequeuing ${front} from the front` },
    { values: nextValues, activeIndex: null, status: 'Dequeued', message: `Dequeued ${front} — everyone else moves up one place`, finalValues: nextValues },
  ];
}

export function makePeekFrames(values: number[]): QueueFrame[] {
  if (values.length === 0) {
    return [{ ...idleFrame(values), status: 'Underflow', message: 'The queue is empty — nothing to peek at.' }];
  }
  return [{ values: [...values], activeIndex: 0, status: 'Peeking', message: `Front of the queue is ${values[0]} — peek never removes it` }];
}
