import { createStepRecorder } from './recursion-engine';
import type { RecursionExample, RecursionStep } from './recursion-types';

// ---------------------------------------------------------------------------
// Shared builder for the "single recursive call" shape:
//   result(v) = base            if isBase(v)
//   result(v) = combine(v, result(next(v)))   otherwise
// Factorial, Sum, and Reverse String all follow this exact execution shape,
// so one generator produces correct steps + call-tree snapshots for all three.
// ---------------------------------------------------------------------------
type LinearConfig<T> = {
  label: (value: T) => string;
  params: (value: T) => string;
  isBase: (value: T) => boolean;
  baseValue: (value: T) => string | number;
  next: (value: T) => T;
  combine: (value: T, childReturn: string | number) => string | number;
  lines: { invoke: number; check: number; baseReturn: number; branch: number; computeReturn: number };
  messages: {
    invoke: (value: T) => string;
    check: (value: T) => string;
    baseReturn: (value: T, result: string | number) => string;
    branch: (value: T, nextValue: T) => string;
    computeReturn: (value: T, childReturn: string | number, result: string | number) => string;
    unwind: (value: T, result: string | number) => string;
  };
  explanations: {
    invoke: (value: T) => string;
    check: (value: T) => string;
    baseReturn: (value: T) => string;
    branch: (value: T, nextValue: T) => string;
    computeReturn: (value: T, childReturn: string | number, result: string | number) => string;
    unwind: (value: T, result: string | number) => string;
  };
};

function buildLinearSteps<T>(input: T, config: LinearConfig<T>): RecursionStep[] {
  const rec = createStepRecorder();
  const { lines, messages, explanations } = config;

  const call = (value: T, parentId: string | null, depth: number, stack: string[]): { id: string; returnValue: string | number } => {
    const node = rec.createCall(config.label(value), config.params(value), depth, parentId);
    const stackWithSelf = [...stack, node.id];
    rec.pushStep('invoke', node.id, lines.invoke, messages.invoke(value), explanations.invoke(value), stackWithSelf);
    rec.pushStep('check-base-case', node.id, lines.check, messages.check(value), explanations.check(value), stackWithSelf);

    let result: string | number;
    if (config.isBase(value)) {
      result = config.baseValue(value);
      rec.setReturnValue(node.id, result);
      rec.setStatus(node.id, 'returned');
      rec.pushStep('base-case-return', node.id, lines.baseReturn, messages.baseReturn(value, result), explanations.baseReturn(value), stackWithSelf);
    } else {
      const nextValue = config.next(value);
      rec.setStatus(node.id, 'waiting');
      rec.pushStep('branch', node.id, lines.branch, messages.branch(value, nextValue), explanations.branch(value, nextValue), stackWithSelf);

      const child = call(nextValue, node.id, depth + 1, stackWithSelf);
      result = config.combine(value, child.returnValue);
      rec.setReturnValue(node.id, result);
      rec.setStatus(node.id, 'returned');
      rec.pushStep('compute-return', node.id, lines.computeReturn, messages.computeReturn(value, child.returnValue, result), explanations.computeReturn(value, child.returnValue, result), stackWithSelf);
    }

    rec.pushStep('unwind', node.id, lines.computeReturn, messages.unwind(value, result), explanations.unwind(value, result), stack);
    return { id: node.id, returnValue: result };
  };

  call(input, null, 0, []);
  return rec.steps;
}

// ---------------------------------------------------------------------------
// Factorial
// ---------------------------------------------------------------------------
const FACTORIAL_CODE = [
  'int factorial(int n) {',
  '    if (n == 0) {',
  '        return 1;',
  '    }',
  '    return n * factorial(n - 1);',
  '}',
];

function buildFactorialSteps(n: number): RecursionStep[] {
  return buildLinearSteps(n, {
    label: (v) => `factorial(${v})`,
    params: (v) => `n = ${v}`,
    isBase: (v) => v === 0,
    baseValue: () => 1,
    next: (v) => v - 1,
    combine: (v, child) => v * (child as number),
    lines: { invoke: 1, check: 2, baseReturn: 3, branch: 5, computeReturn: 5 },
    messages: {
      invoke: (v) => `Calling factorial(${v})`,
      check: (v) => `Checking base case: is n == 0? (n = ${v})`,
      baseReturn: (v) => `Base case reached — factorial(${v}) returns 1`,
      branch: (v, next) => `factorial(${v}) needs factorial(${next}) before it can finish`,
      computeReturn: (v, child, result) => `factorial(${v}) = ${v} * ${child} = ${result}`,
      unwind: (v, result) => `factorial(${v}) returns ${result} to its caller`,
    },
    explanations: {
      invoke: (v) => `A new call, factorial(${v}), is pushed onto the call stack. It will stay on the stack until it has a value to return.`,
      check: (v) => `Every recursive function needs a base case — a condition where it stops calling itself. Here we check if n equals 0${v === 0 ? ', and it does.' : ', but it does not yet.'}`,
      baseReturn: (v) => `n has reached 0, so factorial(${v}) returns 1 immediately without making any further recursive calls. This is the base case.`,
      branch: (v, next) => `Before factorial(${v}) can compute its own result, it must call factorial(${next}) and wait for that call to return a value. This is the recursive case.`,
      computeReturn: (v, child, result) => `factorial(${v - 1}) has returned ${child}, so factorial(${v}) can finish its own work: ${v} * ${child} = ${result}.`,
      unwind: (v, result) => `factorial(${v}) is popped off the call stack, handing the value ${result} back to whoever called it.`,
    },
  });
}

// ---------------------------------------------------------------------------
// Sum of numbers
// ---------------------------------------------------------------------------
const SUM_CODE = [
  'int sum(int n) {',
  '    if (n == 0) {',
  '        return 0;',
  '    }',
  '    return n + sum(n - 1);',
  '}',
];

function buildSumSteps(n: number): RecursionStep[] {
  return buildLinearSteps(n, {
    label: (v) => `sum(${v})`,
    params: (v) => `n = ${v}`,
    isBase: (v) => v === 0,
    baseValue: () => 0,
    next: (v) => v - 1,
    combine: (v, child) => v + (child as number),
    lines: { invoke: 1, check: 2, baseReturn: 3, branch: 5, computeReturn: 5 },
    messages: {
      invoke: (v) => `Calling sum(${v})`,
      check: (v) => `Checking base case: is n == 0? (n = ${v})`,
      baseReturn: (v) => `Base case reached — sum(${v}) returns 0`,
      branch: (v, next) => `sum(${v}) needs sum(${next}) before it can finish`,
      computeReturn: (v, child, result) => `sum(${v}) = ${v} + ${child} = ${result}`,
      unwind: (v, result) => `sum(${v}) returns ${result} to its caller`,
    },
    explanations: {
      invoke: (v) => `A new call, sum(${v}), is pushed onto the call stack.`,
      check: (v) => `We check whether n has counted all the way down to 0${v === 0 ? ', and it has.' : ', but it has not yet.'}`,
      baseReturn: (v) => `n has reached 0, so sum(${v}) returns 0 immediately — there is nothing left to add.`,
      branch: (v, next) => `sum(${v}) needs the result of sum(${next}) first, so it calls itself with a smaller input and waits.`,
      computeReturn: (v, child, result) => `sum(${v - 1}) returned ${child}, so sum(${v}) adds its own n: ${v} + ${child} = ${result}.`,
      unwind: (v, result) => `sum(${v}) is popped off the stack, returning ${result} to its caller.`,
    },
  });
}

// ---------------------------------------------------------------------------
// Reverse string
// ---------------------------------------------------------------------------
const REVERSE_CODE = [
  'String reverse(String s) {',
  '    if (s.length() <= 1) {',
  '        return s;',
  '    }',
  '    return reverse(s.substring(1)) + s.charAt(0);',
  '}',
];

function buildReverseStringSteps(s: string): RecursionStep[] {
  return buildLinearSteps(s, {
    label: (v) => `reverse("${v}")`,
    params: (v) => `s = "${v}"`,
    isBase: (v) => v.length <= 1,
    baseValue: (v) => v,
    next: (v) => v.slice(1),
    combine: (v, child) => `${child}${v.charAt(0)}`,
    lines: { invoke: 1, check: 2, baseReturn: 3, branch: 5, computeReturn: 5 },
    messages: {
      invoke: (v) => `Calling reverse("${v}")`,
      check: (v) => `Checking base case: is s.length() <= 1? (s = "${v}")`,
      baseReturn: (v) => `Base case reached — reverse("${v}") returns "${v}" unchanged`,
      branch: (v, next) => `reverse("${v}") needs reverse("${next}") before it can finish`,
      computeReturn: (v, child, result) => `reverse("${v}") = "${child}" + '${v.charAt(0)}' = "${result}"`,
      unwind: (v, result) => `reverse("${v}") returns "${result}" to its caller`,
    },
    explanations: {
      invoke: (v) => `A new call, reverse("${v}"), is pushed onto the call stack.`,
      check: (v) => `A string of length 0 or 1 is already the same forwards and backwards${v.length <= 1 ? ', and that is true here.' : ', but "' + v + '" is longer than that.'}`,
      baseReturn: (v) => `"${v}" has 1 or 0 characters, so reverse("${v}") returns it unchanged. This is the base case.`,
      branch: (v, next) => `reverse("${v}") calls reverse("${next}") on everything after the first character, and waits for that smaller piece to come back reversed.`,
      computeReturn: (v, child, result) => `The recursive call returned "${child}". Appending the first character, '${v.charAt(0)}', to the end gives "${result}".`,
      unwind: (v, result) => `reverse("${v}") is popped off the stack, returning "${result}" to its caller.`,
    },
  });
}

// ---------------------------------------------------------------------------
// Fibonacci — the one example with two recursive calls per frame, producing
// a branching call tree instead of a straight chain.
// ---------------------------------------------------------------------------
const FIBONACCI_CODE = [
  'int fib(int n) {',
  '    if (n <= 1) {',
  '        return n;',
  '    }',
  '    int left = fib(n - 1);',
  '    int right = fib(n - 2);',
  '    return left + right;',
  '}',
];

function buildFibonacciSteps(n: number): RecursionStep[] {
  const rec = createStepRecorder();

  const call = (value: number, parentId: string | null, depth: number, stack: string[]): number => {
    const node = rec.createCall(`fib(${value})`, `n = ${value}`, depth, parentId);
    const stackWithSelf = [...stack, node.id];
    rec.pushStep('invoke', node.id, 1, `Calling fib(${value})`, `A new call, fib(${value}), is pushed onto the call stack.`, stackWithSelf);
    rec.pushStep('check-base-case', node.id, 2, `Checking base case: is n <= 1? (n = ${value})`, `The base case for Fibonacci stops the branching once n is 0 or 1 — at that point the answer is just n itself.`, stackWithSelf);

    let result: number;
    if (value <= 1) {
      result = value;
      rec.setReturnValue(node.id, result);
      rec.setStatus(node.id, 'returned');
      rec.pushStep('base-case-return', node.id, 3, `Base case reached — fib(${value}) returns ${value}`, `n is 0 or 1, so fib(${value}) returns ${value} immediately with no further calls.`, stackWithSelf);
    } else {
      rec.setStatus(node.id, 'waiting');
      rec.pushStep('branch', node.id, 5, `fib(${value}) needs fib(${value - 1}) first`, `fib(${value}) makes two recursive calls. It calls fib(${value - 1}) first and fully waits for it to finish before starting the second call.`, stackWithSelf);
      const left = call(value - 1, node.id, depth + 1, stackWithSelf);

      rec.pushStep('branch', node.id, 6, `fib(${value}) now needs fib(${value - 2})`, `With fib(${value - 1}) = ${left} in hand, fib(${value}) now makes its second recursive call, fib(${value - 2}).`, stackWithSelf);
      const right = call(value - 2, node.id, depth + 1, stackWithSelf);

      result = left + right;
      rec.setReturnValue(node.id, result);
      rec.setStatus(node.id, 'returned');
      rec.pushStep('compute-return', node.id, 7, `fib(${value}) = fib(${value - 1}) + fib(${value - 2}) = ${left} + ${right} = ${result}`, `Both recursive calls have returned: fib(${value - 1}) = ${left} and fib(${value - 2}) = ${right}. Adding them gives fib(${value}) = ${result}.`, stackWithSelf);
    }

    rec.pushStep('unwind', node.id, 8, `fib(${value}) returns ${result} to its caller`, `fib(${value}) is popped off the call stack, handing ${result} back to whichever call is waiting for it.`, stack);
    return result;
  };

  call(n, null, 0, []);
  return rec.steps;
}

// ---------------------------------------------------------------------------
// Input parsing helpers
// ---------------------------------------------------------------------------
function parseSmallInt(raw: string, { min, max }: { min: number; max: number }) {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: false, error: 'Enter a whole number.' } as const;
  const value = Number(trimmed);
  if (!Number.isInteger(value)) return { ok: false, error: 'Enter a whole number.' } as const;
  if (value < min || value > max) return { ok: false, error: `Choose a number between ${min} and ${max} to keep the trace readable.` } as const;
  return { ok: true, value } as const;
}

function parseShortString(raw: string, maxLength: number) {
  const trimmed = raw.trim();
  if (!trimmed.length) return { ok: false, error: 'Enter at least one character.' } as const;
  if (/\s/.test(trimmed)) return { ok: false, error: 'Use a single word with no spaces.' } as const;
  if (trimmed.length > maxLength) return { ok: false, error: `Keep it to ${maxLength} characters or fewer to keep the trace readable.` } as const;
  return { ok: true, value: trimmed } as const;
}

// ---------------------------------------------------------------------------
// Public catalog
// ---------------------------------------------------------------------------
export const RECURSION_EXAMPLES: RecursionExample[] = [
  {
    id: 'factorial',
    title: 'Factorial',
    description: 'Multiply n by the factorial of everything smaller than it, down to 0.',
    inputLabel: 'n',
    inputType: 'number',
    defaultInput: '4',
    code: FACTORIAL_CODE,
    complexity: { time: 'O(n)', space: 'O(n)' },
    parseInput: (raw) => parseSmallInt(raw, { min: 0, max: 8 }),
    buildSteps: (value) => buildFactorialSteps(value as number),
  },
  {
    id: 'sum',
    title: 'Sum of Numbers',
    description: 'Add n to the sum of everything smaller than it, down to 0.',
    inputLabel: 'n',
    inputType: 'number',
    defaultInput: '5',
    code: SUM_CODE,
    complexity: { time: 'O(n)', space: 'O(n)' },
    parseInput: (raw) => parseSmallInt(raw, { min: 0, max: 10 }),
    buildSteps: (value) => buildSumSteps(value as number),
  },
  {
    id: 'fibonacci',
    title: 'Fibonacci',
    description: 'Each call branches into two smaller calls, forming a recursion tree instead of a straight line.',
    inputLabel: 'n',
    inputType: 'number',
    defaultInput: '4',
    code: FIBONACCI_CODE,
    complexity: { time: 'O(2^n)', space: 'O(n)' },
    parseInput: (raw) => parseSmallInt(raw, { min: 0, max: 6 }),
    buildSteps: (value) => buildFibonacciSteps(value as number),
  },
  {
    id: 'reverse-string',
    title: 'Reverse String',
    description: 'Reverse everything after the first character, then move the first character to the end.',
    inputLabel: 's',
    inputType: 'text',
    defaultInput: 'code',
    code: REVERSE_CODE,
    complexity: { time: 'O(n)', space: 'O(n)' },
    parseInput: (raw) => parseShortString(raw, 6),
    buildSteps: (value) => buildReverseStringSteps(value as string),
  },
];

export const RECURSION_CONCEPTS = [
  { term: 'Recursion', definition: 'A function that solves a problem by calling itself with a smaller version of the same problem.' },
  { term: 'Base case', definition: 'The condition where a recursive function stops calling itself and returns a value directly. Without one, recursion never ends.' },
  { term: 'Recursive case', definition: 'The part of the function where it calls itself again, usually with an input that moves closer to the base case.' },
  { term: 'Call stack', definition: 'The structure the program uses to keep track of function calls. Each call is "pushed" on top when it starts, and "popped" off when it returns.' },
  { term: 'Stack unwinding', definition: 'The process of calls returning one by one, from the deepest call back up to the first — each one uses the value below it to compute its own result.' },
];
