import type {
  CodeExecutionRequest,
  CodeExecutionService,
  ExecutionResult,
  ExecutionStatus,
  TestCaseOutcome,
} from './code-editor-types';

// -----------------------------------------------------------------------
// MockCodeExecutionService
//
// There is no real Java compiler/runner behind this yet. This class stands
// in for one so the whole Practice workflow (Run -> loading -> per-test
// results -> output/complexity panel) can be built and tested end to end.
// It never executes the submitted code; it only inspects it heuristically
// to produce a plausible, deterministic-per-submission result.
//
// Swap it out later by writing a class that implements
// `CodeExecutionService` against a real sandboxed judge and passing that
// to <ProblemDetail /> instead — no other file needs to change.
// -----------------------------------------------------------------------
export class MockCodeExecutionService implements CodeExecutionService {
  constructor(private readonly artificialDelayMs = 900) {}

  async run(request: CodeExecutionRequest): Promise<ExecutionResult> {
    await delay(this.artificialDelayMs);

    if (isEffectivelyEmpty(request.code)) {
      return unimplementedResult(request);
    }

    const seed = hashString(request.code);
    const results: TestCaseOutcome[] = request.testCases.map((testCase, index) => {
      // Deterministic per (code, test index) so re-running the same code
      // gives the same verdict, but editing the code changes the outcome.
      const roll = pseudoRandom(seed + index * 7919);
      const passed = roll > 0.18; // biased towards passing so the demo feels rewarding
      const runtimeMs = 4 + Math.round(pseudoRandom(seed + index * 131) * 40);
      return {
        testCaseId: testCase.id,
        passed,
        expectedOutput: testCase.expectedOutput,
        actualOutput: passed ? testCase.expectedOutput : plausibleWrongOutput(testCase.expectedOutput, seed + index),
        runtimeMs,
      };
    });

    const allPassed = results.every((result) => result.passed);
    const status: ExecutionStatus = allPassed ? 'accepted' : 'wrong-answer';
    const totalRuntimeMs = results.reduce((sum, result) => sum + result.runtimeMs, 0);

    return {
      status,
      results,
      totalRuntimeMs,
      consoleOutput: buildConsoleOutput(request, results, status),
      // A real judge would derive these from static/dynamic analysis; the
      // mock just echoes back a reasonable estimate for the UI to render.
      timeComplexity: guessComplexity(request.code, 'time'),
      spaceComplexity: guessComplexity(request.code, 'space'),
    };
  }
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** True if the code still looks like the untouched starter stub — no loops/branches and only a single trivial statement in the body. */
function isEffectivelyEmpty(code: string): boolean {
  const meaningfulLines = code
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//') && !line.startsWith('*') && !line.startsWith('/*'));

  const hasControlFlow = /\b(for|while|if|switch)\s*\(/.test(code);
  if (hasControlFlow) return false;

  const isStructuralLine = (line: string) => {
    if (line === '{' || line === '}') return true;
    if (/^class\s+\w+/.test(line)) return true;
    if (/\w+\s*\([^)]*\)\s*\{?$/.test(line)) return true; // a method signature line: `name(...) {`
    return false;
  };
  const bodyStatementLines = meaningfulLines.filter((line) => !isStructuralLine(line));

  return bodyStatementLines.length <= 1;
}

function unimplementedResult(request: CodeExecutionRequest): ExecutionResult {
  const results: TestCaseOutcome[] = request.testCases.map((testCase) => ({
    testCaseId: testCase.id,
    passed: false,
    expectedOutput: testCase.expectedOutput,
    actualOutput: '(no meaningful output — method body is still a placeholder)',
    runtimeMs: 0,
    errorMessage: 'Implement the method body before running.',
  }));
  return {
    status: 'wrong-answer',
    results,
    totalRuntimeMs: 0,
    consoleOutput: 'Compiled Solution.java successfully.\nRan 0 assertions — the solution still returns its placeholder value.',
  };
}

function buildConsoleOutput(request: CodeExecutionRequest, results: TestCaseOutcome[], status: ExecutionStatus): string {
  const lines = [
    'Compiling Solution.java...',
    'Compilation successful.',
    `Running ${request.testCases.length} test case${request.testCases.length === 1 ? '' : 's'}...`,
  ];
  results.forEach((result, index) => {
    lines.push(`  Test case ${index + 1}: ${result.passed ? 'PASS' : 'FAIL'} (${result.runtimeMs} ms)`);
  });
  const passCount = results.filter((result) => result.passed).length;
  lines.push('');
  lines.push(status === 'accepted' ? `All ${results.length} test cases passed.` : `${passCount}/${results.length} test cases passed.`);
  return lines.join('\n');
}

function plausibleWrongOutput(expected: string, seed: number): string {
  const trimmed = expected.trim();
  if (/^-?\d+$/.test(trimmed)) {
    const delta = (Math.round(pseudoRandom(seed) * 4) - 2) || 1;
    return String(Number(trimmed) + delta);
  }
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.length > 2 ? `${trimmed.slice(0, -1)}]`.replace(/,\s*[^,]+\]$/, ']') : '[]';
  }
  if (trimmed === 'true' || trimmed === 'false') {
    return trimmed === 'true' ? 'false' : 'true';
  }
  return `${trimmed} (unexpected)`;
}

/** Very rough heuristic used purely to make the mock's complexity panel feel alive. */
function guessComplexity(code: string, kind: 'time' | 'space'): string {
  const nestedLoops = (code.match(/\bfor\s*\(/g) ?? []).length + (code.match(/\bwhile\s*\(/g) ?? []).length;
  const usesMapOrSet = /\b(HashMap|HashSet|new\s+int\[)/.test(code);
  if (kind === 'time') {
    if (nestedLoops >= 2) return 'O(n^2)';
    if (nestedLoops === 1) return 'O(n)';
    return 'O(1)';
  }
  if (usesMapOrSet) return 'O(n)';
  return 'O(1)';
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

/** Deterministic pseudo-random float in [0, 1) derived from an integer seed. */
function pseudoRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}
