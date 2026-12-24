// Core data structures for the Recursion Visualizer.
// These are intentionally decoupled from any UI component: a "recursion
// example" knows how to turn an input into an ordered list of execution
// steps, and every step carries a full snapshot of the call tree so the
// UI can render the call stack, the recursion tree, and the explanation
// panel purely from `RecursionStep` data.

/** Lifecycle status of a single function call (a node in the call tree). */
export type CallStatus = 'pending' | 'active' | 'waiting' | 'returned';

/** One function call, e.g. `factorial(3)`. Forms a tree via parent/child ids. */
export type CallNode = {
  /** Stable id used to key the node across steps, e.g. "call-3". */
  id: string;
  /** Human readable call label, e.g. "factorial(3)". */
  label: string;
  /** Short parameter summary shown inside stack/tree cells, e.g. "n = 3". */
  paramsText: string;
  /** Depth in the call tree; the root call is depth 0. */
  depth: number;
  parentId: string | null;
  childIds: string[];
  /** Value the call has returned, once known. */
  returnValue: string | number | null;
  status: CallStatus;
};

/** The kind of thing that just happened, used to drive messaging + styling. */
export type RecursionStepKind =
  | 'invoke'
  | 'check-base-case'
  | 'base-case-return'
  | 'branch'
  | 'compute-return'
  | 'unwind';

/** A single, meaningful step in a recursive execution. */
export type RecursionStep = {
  id: string;
  kind: RecursionStepKind;
  /** The call this step is happening "inside" of. */
  activeNodeId: string;
  /** 1-indexed line number in the example's code to highlight. */
  codeLine: number;
  /** Short status-line message, e.g. "Base case reached: return 1". */
  message: string;
  /** Longer, beginner-friendly explanation of what/why. */
  explanation: string;
  /** Full snapshot of every call created so far, in creation order. */
  tree: CallNode[];
  /** Ids of calls currently on the call stack, root-first, active-last. */
  stack: string[];
};

export type RecursionInputType = 'number' | 'text';

export type RecursionExampleId = 'factorial' | 'sum' | 'fibonacci' | 'reverse-string';

export type RecursionConcept = {
  term: string;
  definition: string;
};

/** A self-contained recursion example: code, metadata, and a step builder. */
export type RecursionExample = {
  id: RecursionExampleId;
  title: string;
  description: string;
  inputLabel: string;
  inputType: RecursionInputType;
  defaultInput: string;
  /** Java source, one entry per line (index + 1 == line number). */
  code: string[];
  complexity: { time: string; space: string };
  /** Validates + normalizes raw text input; returns an error message if invalid. */
  parseInput: (raw: string) => { ok: true; value: string | number } | { ok: false; error: string };
  /** Builds the ordered list of execution steps for a parsed input value. */
  buildSteps: (value: string | number) => RecursionStep[];
};
