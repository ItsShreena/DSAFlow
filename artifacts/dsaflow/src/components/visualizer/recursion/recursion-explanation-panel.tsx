import { GitCompareArrows } from 'lucide-react';
import type { RecursionStep } from './recursion-types';

type RecursionExplanationPanelProps = {
  steps: RecursionStep[];
  currentStep: number;
  activeLabel: string;
};

export function RecursionExplanationPanel({ steps, currentStep, activeLabel }: RecursionExplanationPanelProps) {
  const visibleSteps = steps.slice(0, currentStep + 1);
  const current = steps[currentStep];

  return (
    <section className="card recursion-explanation-card" data-testid="card-recursion-explanation">
      <div className="visualizer-card-heading">
        <div>
          <p className="eyebrow">Step by step</p>
          <h2>What is happening</h2>
        </div>
        <GitCompareArrows size={17} className="muted" />
      </div>
      <div className="visualizer-target">
        <span>Current call</span>
        <strong>{activeLabel || '—'}</strong>
      </div>
      {current && <p className="recursion-current-explanation" data-testid="text-recursion-current-explanation">{current.explanation}</p>}
      <div className="explanation-steps recursion-step-feed" data-testid="list-recursion-steps" aria-live="polite">
        {visibleSteps.map((step, index) => (
          <div className={`explanation-step ${index === currentStep ? 'current' : ''}`} key={step.id} data-testid={`text-recursion-step-${index}`}>
            <span className="explanation-step-icon">{index + 1}</span>
            <span>{step.message}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
