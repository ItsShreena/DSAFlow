import type { PositionedTreeNode } from './tree-utils';

type TreeNodeProps = {
  node: PositionedTreeNode;
  active: boolean;
  visited: boolean;
};

export function TreeNode({ node, active, visited }: TreeNodeProps) {
  return (
    <g className={`tree-node ${active ? 'active' : ''} ${visited ? 'visited' : ''}`} transform={`translate(${node.x}, ${node.y})`} data-testid={`tree-node-${node.value}`}>
      <circle r="25" />
      <text className="tree-node-value" textAnchor="middle" dy="6">{node.value}</text>
      <text className="tree-node-depth" textAnchor="middle" dy="47">depth {node.depth}</text>
    </g>
  );
}