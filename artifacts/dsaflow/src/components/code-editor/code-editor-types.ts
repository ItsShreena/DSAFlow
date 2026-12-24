// Contract between the Practice UI and whatever actually runs the code.
// Today `MockCodeExecutionService` (see mock-execution-service.ts) implements
// this by faking a judge run. Later, a real service (a sandboxed Java
// compiler/runner reached over HTTP, a websocket, etc.) can implement the
// same `CodeExecutionService` interface and be swapped in with a one-line
// change on the Practice page — no UI component needs to change.

/** Languages the editor knows how to highlight/run. Java is the only one wired up today. */
export type SupportedLanguage = 'java';

/** A single sample or hidden test case for a problem. */
export type TestCase = {
  id: string;
  /** Short label shown in the UI, e.g. "Test case 1". */
  label: string;
  /** Human-readable input, exactly as it should be displayed. */
  input: string;
  /** Human-readable expected output. */
  expectedOutput: string;
  /** Hidden test cases are run but their input/output aren't revealed. */
  hidden?: boolean;
};

/** Everything a code execution service needs to evaluate a submission. */
export type CodeExecutionRequest = {
  code: string;
  language: SupportedLanguage;
  testCases: TestCase[];
  /** Optional identifier so a real backend can look up problem-specific judge config. */
  problemId?: string;
};

export type TestCaseOutcome = {
  testCaseId: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  runtimeMs: number;
  errorMessage?: string;
};

export type ExecutionStatus = 'accepted' | 'wrong-answer' | 'compile-error' | 'runtime-error' | 'timeout';

/** The full result of running a submission against a set of test cases. */
export type ExecutionResult = {
  status: ExecutionStatus;
  results: TestCaseOutcome[];
  /** Combined stdout/compiler output shown in the Output panel. */
  consoleOutput: string;
  /** Estimated Big-O time complexity of the submission, if the service can produce one. */
  timeComplexity?: string;
  /** Estimated Big-O space complexity of the submission, if the service can produce one. */
  spaceComplexity?: string;
  totalRuntimeMs: number;
};

/** Implement this against a real judge to replace the mock without touching any UI. */
export interface CodeExecutionService {
  run(request: CodeExecutionRequest): Promise<ExecutionResult>;
}
