import { Layers } from 'lucide-react';
import type { CallNode } from './recursion-types';

type RecursionCallStackProps = {
  tree: CallNode[];
  stackIds: string[];
  activeNodeId: string;
};

export function RecursionCallStack({ tree, stackIds, activeNodeId }: RecursionCallStackProps) {
  const byId = new Map(tree.map((node) => [node.id, node]));
  const framesTopFirst = [...stackIds].reverse();

  return (
    <div className="recursion-stack" data-testid="card-recursion-call-stack">
      <div className="visualizer-card-heading">
        <div>
          <p className="eyebrow">Call stack</p>
          <h2>Pushed &amp; popped calls</h2>
        </div>
        <Layers size={17} className="muted" />
      </div>
      {framesTopFirst.length === 0 ? (
        <div className="recursion-stack-empty" data-testid="text-recursion-stack-empty">Stack is empty — no active calls right now.</div>
      ) : (
        <div className="recursion-stack-frames" data-testid="list-recursion-stack-frames">
          {framesTopFirst.map((id, index) => {
            const node = byId.get(id);
            if (!node) return null;
            const isTop = index === 0;
            const isActive = id === activeNodeId;
            return (
              <div
                key={id}
                className={`recursion-stack-frame ${node.status} ${isActive ? 'active' : ''}`}
                data-testid={`recursion-stack-frame-${id}`}
              >
                <div className="recursion-stack-frame-top">
                  <span className="recursion-stack-frame-label">{node.label}</span>
                  {isTop && <span className="recursion-stack-top-tag">top</span>}
                </div>
                <span className="recursion-stack-frame-params">{node.paramsText}</span>
                {node.returnValue !== null && <span className="recursion-stack-frame-return">returns {String(node.returnValue)}</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
