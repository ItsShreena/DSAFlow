import type { CallNode } from './recursion-types';

export type PositionedCallNode = CallNode & { x: number; y: number };
export type CallTreeEdge = { from: string; to: string };

const NODE_SPACING_X = 108;
const ROW_HEIGHT = 96;
const TOP_PADDING = 56;
const SIDE_PADDING = 64;

/**
 * Lays out a (possibly branching) call tree left-to-right by leaf order and
 * top-to-bottom by call depth — the same idea used for the binary tree
 * visualizer, generalized to nodes with 0, 1, or 2 children.
 */
export function layoutCallTree(nodes: CallNode[]): { positioned: PositionedCallNode[]; edges: CallTreeEdge[]; width: number; height: number } {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const positions = new Map<string, { x: number; y: number }>();
  let leafIndex = 0;
  let maxDepth = 0;

  const walk = (node: CallNode): number => {
    maxDepth = Math.max(maxDepth, node.depth);
    if (node.childIds.length === 0) {
      const x = SIDE_PADDING + leafIndex * NODE_SPACING_X;
      leafIndex += 1;
      positions.set(node.id, { x, y: TOP_PADDING + node.depth * ROW_HEIGHT });
      return x;
    }
    const childXs = node.childIds.map((id) => {
      const child = byId.get(id);
      return child ? walk(child) : 0;
    });
    const x = childXs.reduce((sum, value) => sum + value, 0) / childXs.length;
    positions.set(node.id, { x, y: TOP_PADDING + node.depth * ROW_HEIGHT });
    return x;
  };

  const roots = nodes.filter((node) => !node.parentId);
  roots.forEach(walk);

  const positioned: PositionedCallNode[] = nodes.map((node) => {
    const position = positions.get(node.id) ?? { x: SIDE_PADDING, y: TOP_PADDING };
    return { ...node, x: position.x, y: position.y };
  });

  const edges: CallTreeEdge[] = nodes
    .filter((node) => node.parentId)
    .map((node) => ({ from: node.parentId as string, to: node.id }));

  const width = Math.max(360, leafIndex * NODE_SPACING_X + SIDE_PADDING);
  const height = Math.max(180, (maxDepth + 1) * ROW_HEIGHT + TOP_PADDING);

  return { positioned, edges, width, height };
}
