export type BinaryTreeNode = {
  id: string;
  value: number;
  left: BinaryTreeNode | null;
  right: BinaryTreeNode | null;
};

export type TreeTraversal = 'preorder' | 'inorder' | 'postorder' | 'levelorder';

export type PositionedTreeNode = {
  id: string;
  value: number;
  x: number;
  y: number;
  depth: number;
};

export type TreeEdge = {
  from: string;
  to: string;
};

let nodeSequence = 0;

function createNode(value: number): BinaryTreeNode {
  nodeSequence += 1;
  return { id: `tree-node-${nodeSequence}`, value, left: null, right: null };
}

export function createTree(values: number[]): BinaryTreeNode | null {
  return values.reduce<BinaryTreeNode | null>((root, value) => insertNode(root, value), null);
}

export function insertNode(root: BinaryTreeNode | null, value: number): BinaryTreeNode {
  if (!root) return createNode(value);
  if (value === root.value) return root;
  if (value < root.value) return { ...root, left: insertNode(root.left, value) };
  return { ...root, right: insertNode(root.right, value) };
}

export function searchPath(root: BinaryTreeNode | null, value: number): BinaryTreeNode[] {
  const path: BinaryTreeNode[] = [];
  let current = root;
  while (current) {
    path.push(current);
    if (current.value === value) break;
    current = value < current.value ? current.left : current.right;
  }
  return path;
}

export function deleteNode(root: BinaryTreeNode | null, value: number): BinaryTreeNode | null {
  if (!root) return null;
  if (value < root.value) return { ...root, left: deleteNode(root.left, value) };
  if (value > root.value) return { ...root, right: deleteNode(root.right, value) };
  if (!root.left) return root.right;
  if (!root.right) return root.left;
  let successor = root.right;
  while (successor.left) successor = successor.left;
  return { ...root, value: successor.value, right: deleteNode(root.right, successor.value) };
}

export function findNode(root: BinaryTreeNode | null, value: number): BinaryTreeNode | null {
  return searchPath(root, value).find((node) => node.value === value) ?? null;
}

export function getTraversal(root: BinaryTreeNode | null, traversal: TreeTraversal): BinaryTreeNode[] {
  const nodes: BinaryTreeNode[] = [];
  const walk = (node: BinaryTreeNode | null) => {
    if (!node) return;
    if (traversal === 'preorder') nodes.push(node);
    walk(node.left);
    if (traversal === 'inorder') nodes.push(node);
    walk(node.right);
    if (traversal === 'postorder') nodes.push(node);
  };
  if (traversal === 'levelorder') {
    const queue = root ? [root] : [];
    while (queue.length) {
      const node = queue.shift();
      if (!node) continue;
      nodes.push(node);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    return nodes;
  }
  walk(root);
  return nodes;
}

export function getTreeLayout(root: BinaryTreeNode | null): { nodes: PositionedTreeNode[]; edges: TreeEdge[]; width: number; height: number } {
  const nodes: PositionedTreeNode[] = [];
  const edges: TreeEdge[] = [];
  let inorderIndex = 0;
  let maxDepth = 0;

  const walk = (node: BinaryTreeNode | null, depth: number) => {
    if (!node) return;
    walk(node.left, depth + 1);
    nodes.push({ id: node.id, value: node.value, x: 60 + inorderIndex * 92, y: 52 + depth * 82, depth });
    inorderIndex += 1;
    maxDepth = Math.max(maxDepth, depth);
    walk(node.right, depth + 1);
  };

  const addEdges = (node: BinaryTreeNode | null) => {
    if (!node) return;
    if (node.left) edges.push({ from: node.id, to: node.left.id });
    if (node.right) edges.push({ from: node.id, to: node.right.id });
    addEdges(node.left);
    addEdges(node.right);
  };

  walk(root, 0);
  addEdges(root);
  return { nodes, edges, width: Math.max(520, nodes.length * 92 + 28), height: Math.max(210, (maxDepth + 1) * 82 + 80) };
}

export function parseTreeInput(input: string): number[] {
  return input
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => Number(part))
    .filter((value, index, values) => Number.isFinite(value) && values.indexOf(value) === index)
    .slice(0, 15);
}