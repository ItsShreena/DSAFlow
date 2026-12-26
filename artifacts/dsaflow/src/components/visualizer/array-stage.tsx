import { ArrowRight, ChevronRight } from 'lucide-react';
import type { ArrayFrame, ArrayOperation } from './visualizer-types';

type ArrayStageProps = {
  frame: ArrayFrame;
  operation: ArrayOperation;
};

export function ArrayStage({ frame, operation }: ArrayStageProps) {
  return (
    <div className="array-stage-wrap">
      <div className="array-stage-label"><span>ARRAY STATE</span><span>{frame.values.length} slots</span></div>
      <div className="array-stage" data-testid="array-visual-stage">
        {frame.values.map((value, index) => {
          const isActive = frame.activeIndex === index;
          const isComparing = frame.compareIndex === index;
          const isShifting = frame.shiftIndices?.includes(index);
          const className = [
            'array-cell',
            isActive ? `active ${frame.status.toLowerCase().replace(' ', '-')}` : '',
            isComparing ? 'compare' : '',
            isShifting ? 'shifting' : '',
            value === null ? 'empty' : '',
          ].filter(Boolean).join(' ');
          return (
            <div className="array-cell-wrap" key={`${index}-${value ?? 'empty'}`} data-testid={`array-cell-${index}`}>
              <div className={className}>
                <span className="array-cell-index">index {index}</span>
                <strong>{value ?? '·'}</strong>
                {isActive && operation !== 'idle' && <span className="array-cell-pointer"><ChevronRight size={12} /> current</span>}
              </div>
              {isShifting && index < frame.values.length - 1 && <ArrowRight size={13} className="array-shift-arrow" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
      <div className={`array-stage-status ${frame.status.toLowerCase().replace(' ', '-')}`} data-testid="status-array-operation" aria-live="polite">
        <span className="status-dot" />
        <strong>{frame.status}</strong>
        <span>{frame.message}</span>
      </div>
    </div>
  );
}