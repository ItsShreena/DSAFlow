import { useMemo } from 'react';
import { GitBranch } from 'lucide-react';
import { layoutCallTree } from './recursion-layout';
import type { CallNode } from './recursion-types';

type RecursionTreeCanvasProps = {
  tree: CallNode[];
  activeNodeId: string;
};

export function RecursionTreeCanvas({ tree, activeNodeId }: RecursionTreeCanvasProps) {
  const layout = useMemo(() => layoutCallTree(tree), [tree]);

  if (!tree.length) {
    return (
      <div className="recursion-tree-empty" data-testid="text-recursion-tree-empty">
        <GitBranch size={26} />
        <span>Press Next Step or Play to start tracing the recursion.</span>
      </div>
    );
  }

  return (
    <div className="recursion-tree-scroll">
      <svg className="recursion-tree-canvas" viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="Recursion call tree">
        <g className="recursion-tree-edges">
          {layout.edges.map((edge) => {
            const from = layout.positioned.find((node) => node.id === edge.from);
            const to = layout.positioned.find((node) => node.id === edge.to);
            if (!from || !to) return null;
            return <line key={`${edge.from}-${edge.to}`} x1={from.x} y1={from.y + 22} x2={to.x} y2={to.y - 22} />;
          })}
        </g>
        <g className="recursion-tree-nodes">
          {layout.positioned.map((node) => (
            <g
              key={node.id}
              className={`recursion-tree-node ${node.status} ${node.id === activeNodeId ? 'active' : ''}`}
              transform={`translate(${node.x}, ${node.y})`}
              data-testid={`recursion-tree-node-${node.id}`}
            >
              <rect x={-48} y={-22} width={96} height={44} rx={9} />
              <text className="recursion-tree-node-label" textAnchor="middle" dy={-3}>{node.label}</text>
              <text className="recursion-tree-node-return" textAnchor="middle" dy={13}>
                {node.returnValue !== null ? `→ ${node.returnValue}` : node.status === 'waiting' ? 'waiting…' : node.status === 'active' ? 'running…' : ''}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
