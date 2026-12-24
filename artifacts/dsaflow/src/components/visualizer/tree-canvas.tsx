import { useMemo } from 'react';
import { Network } from 'lucide-react';
import { TreeNode } from './tree-node';
import { getTreeLayout, type BinaryTreeNode } from './tree-utils';

type TreeCanvasProps = {
  root: BinaryTreeNode | null;
  activeId: string | null;
  visitedIds: string[];
};

export function TreeCanvas({ root, activeId, visitedIds }: TreeCanvasProps) {
  const layout = useMemo(() => getTreeLayout(root), [root]);
  if (!root) {
    return <div className="tree-empty-state"><Network size={28} /><strong>Your tree is empty</strong><span>Enter a few values or generate a random tree to begin.</span></div>;
  }
  return (
    <div className="tree-canvas-scroll">
      <svg className="tree-canvas" viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="Binary tree visualization">
        <g className="tree-edges">
          {layout.edges.map((edge) => {
            const from = layout.nodes.find((node) => node.id === edge.from);
            const to = layout.nodes.find((node) => node.id === edge.to);
            if (!from || !to) return null;
            return <line key={`${edge.from}-${edge.to}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
          })}
        </g>
        <g className="tree-nodes">
          {layout.nodes.map((node) => <TreeNode key={node.id} node={node} active={node.id === activeId} visited={visitedIds.includes(node.id)} />)}
        </g>
      </svg>
    </div>
  );
}