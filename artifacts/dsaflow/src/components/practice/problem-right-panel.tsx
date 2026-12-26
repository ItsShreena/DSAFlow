import { Check, Gauge, Lock, Terminal, X } from 'lucide-react';
import type { ExecutionResult, TestCase } from '@/components/code-editor/code-editor-types';

type ProblemRightPanelProps = {
  testCases: TestCase[];
  result: ExecutionResult | null;
  isRunning: boolean;
  expectedComplexity: { time: string; space: string };
  onMarkSolved: () => Promise<void>;
  isSolved: boolean;
};

export function ProblemRightPanel({
  testCases,
  result,
  isRunning,
  expectedComplexity,
  onMarkSolved,
  isSolved,
}: ProblemRightPanelProps) {
  const outcomeFor = (testCaseId: string) =>
    result?.results.find((item) => item.testCaseId === testCaseId);

  return (
    <aside className="problem-right-panel" data-testid="card-problem-right-panel">
      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Verify</p>
            <h2>Test cases</h2>
          </div>
          {result && (
            <span
              className={`badge ${result.status === 'accepted' ? 'badge-teal' : 'badge-red'}`}
              data-testid="status-testcases-summary"
            >
              {result.results.filter((item) => item.passed).length}/{result.results.length} passed
            </span>
          )}
        </div>

        <div className="problem-testcase-list" data-testid="list-problem-testcases">
          {testCases.map((testCase, index) => {
            const outcome = outcomeFor(testCase.id);
            const statusClass = !result ? 'idle' : outcome?.passed ? 'passed' : 'failed';

            return (
              <div
                className={`problem-testcase ${statusClass}`}
                key={testCase.id}
                data-testid={`row-testcase-${testCase.id}`}
              >
                <div className="problem-testcase-heading">
                  <span>{testCase.hidden ? `Hidden test ${index + 1}` : testCase.label}</span>
                  {isRunning ? (
                    <span className="problem-testcase-status running">Running…</span>
                  ) : outcome ? (
                    <span className={`problem-testcase-status ${outcome.passed ? 'passed' : 'failed'}`}>
                      {outcome.passed ? <Check size={12} /> : <X size={12} />}
                      {outcome.passed ? 'Passed' : 'Failed'}
                    </span>
                  ) : (
                    <span className="problem-testcase-status">Not run</span>
                  )}
                </div>

                {testCase.hidden ? (
                  <p className="problem-testcase-hidden">
                    <Lock size={11} /> Input and expected output are hidden until you pass the visible cases.
                  </p>
                ) : (
                  <>
                    <div className="problem-testcase-row">
                      <span>Input</span><code>{testCase.input}</code>
                    </div>
                    <div className="problem-testcase-row">
                      <span>Expected</span><code>{testCase.expectedOutput}</code>
                    </div>
                    {outcome && !outcome.passed && (
                      <div className="problem-testcase-row mismatch">
                        <span>Got</span><code>{outcome.actualOutput}</code>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Console</p>
            <h2>Output</h2>
          </div>
          <div className="problem-output-actions">
            <span className="badge badge-teal" data-testid="badge-simulated-output">Simulated</span>
            <Terminal size={17} className="muted" />
          </div>
        </div>

        <pre className="problem-output" data-testid="text-problem-output">
          {isRunning
            ? 'Compiling and running your solution…'
            : result
              ? result.consoleOutput
              : 'Run your code to see output here.'}
        </pre>
      </section>

      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Efficiency</p>
            <h2>Complexity</h2>
          </div>
          <Gauge size={17} className="muted" />
        </div>

        <div className="complexity-list problem-complexity-list">
          <div>
            <span>Time (yours)</span>
            <strong data-testid="text-time-complexity">
              {isRunning ? '…' : result?.timeComplexity ?? '—'}
            </strong>
          </div>
          <div>
            <span>Space (yours)</span>
            <strong data-testid="text-space-complexity">
              {isRunning ? '…' : result?.spaceComplexity ?? '—'}
            </strong>
          </div>
          <div>
            <span>Typical solution</span>
            <strong>{expectedComplexity.time} time · {expectedComplexity.space} space</strong>
          </div>
        </div>

        <p className="problem-complexity-note">
          Complexity here is an estimate from a mock judge — it's meant to keep the workflow testable, not to be a precise static analysis.
        </p>
      </section>

      <section className="card problem-panel-section">
        <button
          type="button"
          className="button-primary"
          data-testid="button-mark-solved"
          onClick={() => void onMarkSolved()}
          disabled={isSolved}
        >
          {isSolved ? 'Solved' : 'Mark as solved'}
        </button>
      </section>
    </aside>
  );
}