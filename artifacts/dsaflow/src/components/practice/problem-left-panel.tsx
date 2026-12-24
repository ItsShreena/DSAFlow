import { useState } from 'react';
import { BookOpen, Lightbulb, ListChecks, ScrollText } from 'lucide-react';
import type { ProblemDetail } from '@/data/problem-details';

type ProblemLeftPanelProps = {
  detail: ProblemDetail;
};

export function ProblemLeftPanel({ detail }: ProblemLeftPanelProps) {
  const [revealedHints, setRevealedHints] = useState(0);

  return (
    <aside className="problem-left-panel" data-testid="card-problem-left-panel">
      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Problem</p>
            <h2>Statement</h2>
          </div>
          <ScrollText size={17} className="muted" />
        </div>
        <div className="problem-statement" data-testid="text-problem-statement">
          {detail.statement.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      </section>

      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Walkthrough</p>
            <h2>Examples</h2>
          </div>
          <BookOpen size={17} className="muted" />
        </div>
        <div className="problem-examples-list" data-testid="list-problem-examples">
          {detail.examples.map((example, index) => (
            <div className="problem-example" key={index} data-testid={`text-problem-example-${index}`}>
              <span className="problem-example-label">Example {index + 1}</span>
              <div className="problem-example-row"><span>Input</span><code>{example.input}</code></div>
              <div className="problem-example-row"><span>Output</span><code>{example.output}</code></div>
              {example.explanation && <p className="problem-example-explanation">{example.explanation}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Rules</p>
            <h2>Constraints</h2>
          </div>
          <ListChecks size={17} className="muted" />
        </div>
        <ul className="problem-constraints-list" data-testid="list-problem-constraints">
          {detail.constraints.map((constraint, index) => <li key={index}>{constraint}</li>)}
        </ul>
      </section>

      <section className="card problem-panel-section">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Stuck?</p>
            <h2>Hints</h2>
          </div>
          <Lightbulb size={17} className="muted" />
        </div>
        <div className="problem-hints" data-testid="list-problem-hints">
          {detail.hints.slice(0, revealedHints).map((hint, index) => (
            <div className="problem-hint" key={index} data-testid={`text-problem-hint-${index}`}>
              <span className="problem-hint-number">{index + 1}</span>
              <p>{hint}</p>
            </div>
          ))}
          {revealedHints < detail.hints.length && (
            <button
              type="button"
              className="button-secondary problem-hint-reveal"
              onClick={() => setRevealedHints((count) => count + 1)}
              data-testid="button-reveal-hint"
            >
              <Lightbulb size={13} /> Reveal hint {revealedHints + 1} of {detail.hints.length}
            </button>
          )}
        </div>
      </section>
    </aside>
  );
}
