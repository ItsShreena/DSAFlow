import type { CallNode, CallStatus, RecursionStep, RecursionStepKind } from './recursion-types';

/**
 * Small mutable helper shared by every example's `buildSteps` implementation.
 * It owns the growing set of call nodes and appends immutable step snapshots
 * so the UI never has to know how a particular example computes its result.
 */
export function createStepRecorder() {
  const nodes = new Map<string, CallNode>();
  const steps: RecursionStep[] = [];
  let counter = 0;

  const snapshotTree = (): CallNode[] => Array.from(nodes.values()).map((node) => ({ ...node }));

  const createCall = (label: string, paramsText: string, depth: number, parentId: string | null): CallNode => {
    const id = `call-${counter}`;
    counter += 1;
    const node: CallNode = { id, label, paramsText, depth, parentId, childIds: [], returnValue: null, status: 'active' };
    nodes.set(id, node);
    if (parentId) {
      const parent = nodes.get(parentId);
      if (parent) parent.childIds.push(id);
    }
    return node;
  };

  const setStatus = (id: string, status: CallStatus) => {
    const node = nodes.get(id);
    if (node) node.status = status;
  };

  const setReturnValue = (id: string, value: string | number) => {
    const node = nodes.get(id);
    if (node) node.returnValue = value;
  };

  const pushStep = (kind: RecursionStepKind, activeNodeId: string, codeLine: number, message: string, explanation: string, stack: string[]) => {
    steps.push({
      id: `step-${steps.length}`,
      kind,
      activeNodeId,
      codeLine,
      message,
      explanation,
      tree: snapshotTree(),
      stack: [...stack],
    });
  };

  return { nodes, steps, createCall, setStatus, setReturnValue, pushStep };
}
