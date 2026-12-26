import { CheckCircle2, Circle, GitCompareArrows } from 'lucide-react';
import type { ArrayFrame, ArrayOperation } from './visualizer-types';

type ExplanationPanelProps = {
  operation: ArrayOperation;
  frames: ArrayFrame[];
  currentStep: number;
  target: string;
};

const labels: Record<ArrayOperation, string> = {
  idle: 'Ready to visualize',
  search: 'Search walkthrough',
  insert: 'Insert walkthrough',
  delete: 'Delete walkthrough',
  update: 'Update walkthrough',
};

export function ExplanationPanel({ operation, frames, currentStep, target }: ExplanationPanelProps) {
  const visibleFrames = frames.slice(0, currentStep + 1);
  const currentFrame = frames[currentStep];
  const comparisonCount = currentFrame?.comparisons ?? 0;
  return (
    <section className="card visualizer-explanation-card" data-testid="card-visualizer-explanation">
      <div className="visualizer-card-heading"><div><p className="eyebrow">Step by step</p><h2>{labels[operation]}</h2></div><GitCompareArrows size={17} className="muted" /></div>
      {operation !== 'idle' && <div className="visualizer-target"><span>{operation === 'search' ? 'Searching for' : 'Working with'}</span><strong>{target || '—'}</strong></div>}
      <div className="explanation-steps" aria-live="polite">
        {visibleFrames.map((frame, index) => <div className={`explanation-step ${index === currentStep ? 'current' : ''}`} key={`${frame.message}-${index}`} data-testid={`text-visualizer-step-${index}`}><span className="explanation-step-icon">{index === currentStep ? <Circle size={12} /> : frame.status === 'Found' || frame.status === 'Inserted' || frame.status === 'Updated' ? <CheckCircle2 size={13} /> : <span>{index + 1}</span>}</span><span>{frame.message}</span></div>)}
      </div>
      <div className="explanation-metrics">
        <div><span>Current index</span><strong>{currentFrame?.activeIndex ?? '—'}</strong></div>
        <div><span>Comparisons</span><strong>{comparisonCount}</strong></div>
      </div>
    </section>
  );
}