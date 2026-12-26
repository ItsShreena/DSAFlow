// Pure step-generation logic for the linked list visualizer — no React, no DOM.
// The page (`pages/linked-list-visualizer.tsx`) renders these frames; `linked-list.test.ts` verifies them.

export type ListOperation = 'insert-head' | 'insert-tail' | 'delete' | 'search';
export type ListStatus = 'Ready' | 'Traversing' | 'Inserting' | 'Linking' | 'Deleting' | 'Found' | 'Not found' | 'Full';

export type ListFrame = {
  values: number[]; // index 0 = head
  activeIndex: number | null;
  status: ListStatus;
  message: string;
  leaving?: boolean;
  found?: boolean;
  finalValues?: number[];
};

export const INITIAL_LIST = [7, 15, 22, 9];
export const MAX_NODES = 8;
export const OPERATION_LABELS: Record<ListOperation, string> = {
  'insert-head': 'Insert at head',
  'insert-tail': 'Insert at tail',
  delete: 'Delete value',
  search: 'Search value',
};
export const JAVA_SNIPPET = [
  'class Node { int val; Node next; Node(int v) { val = v; } }',
  '',
  'Node insertAtHead(Node head, int v) {',
  '    Node n = new Node(v);',
  '    n.next = head;',
  '    return n;            // new head',
  '}',
  '',
  'Node delete(Node head, int v) {',
  '    if (head == null) return null;',
  '    if (head.val == v) return head.next;',
  '    Node cur = head;',
  '    while (cur.next != null && cur.next.val != v)',
  '        cur = cur.next;',
  '    if (cur.next != null) cur.next = cur.next.next;',
  '    return head;',
  '}',
].join('\n');

export const idleFrame = (values: number[]): ListFrame => ({
  values: [...values],
  activeIndex: null,
  status: 'Ready',
  message: 'Choose an operation to see how the pointers move.',
});

export const fullFrame = (values: number[]): ListFrame => ({
  ...idleFrame(values),
  status: 'Full',
  message: `The list already holds the maximum of ${MAX_NODES} nodes in this demo.`,
});

export function traversalFrames(values: number[], stopAt: number | null, label: (value: number, index: number, isLast: boolean) => string): ListFrame[] {
  const end = stopAt === null ? values.length - 1 : stopAt;
  const frames: ListFrame[] = [];
  for (let index = 0; index <= end; index += 1) {
    frames.push({ values: [...values], activeIndex: index, status: 'Traversing', message: label(values[index], index, index === values.length - 1) });
  }
  return frames;
}

export function makeInsertHeadFrames(values: number[], value: number): ListFrame[] {
  if (values.length >= MAX_NODES) return [fullFrame(values)];
  const nextValues = [value, ...values];
  return [
    { ...idleFrame(values), status: 'Inserting', message: `Create a new node holding ${value}` },
    { ...idleFrame(values), status: 'Linking', activeIndex: values.length ? 0 : null, message: `Point the new node's next at the current head ${values.length ? `(${values[0]})` : '(null — the list is empty)'}` },
    { values: nextValues, activeIndex: 0, status: 'Inserting', message: `Move head to the new node — ${value} is now the first node`, finalValues: nextValues },
  ];
}

export function makeInsertTailFrames(values: number[], value: number): ListFrame[] {
  if (values.length >= MAX_NODES) return [fullFrame(values)];
  if (values.length === 0) return makeInsertHeadFrames(values, value);
  const nextValues = [...values, value];
  return [
    ...traversalFrames(values, null, (current, _index, isLast) => (isLast ? `curr is ${current} and its next is null — this is the tail` : `curr is ${current}; next isn't null, so keep walking`)),
    { values: [...values], activeIndex: values.length - 1, status: 'Linking', message: `Set the tail's next to a new node holding ${value}` },
    { values: nextValues, activeIndex: nextValues.length - 1, status: 'Inserting', message: `Appended ${value} at the tail`, finalValues: nextValues },
  ];
}

export function makeSearchFrames(values: number[], target: number): ListFrame[] {
  if (values.length === 0) return [{ ...idleFrame(values), status: 'Not found', message: 'The list is empty — there is nothing to search.' }];
  const foundIndex = values.indexOf(target);
  if (foundIndex === -1) {
    return [
      ...traversalFrames(values, null, (current) => `curr is ${current} — not ${target}, move to next`),
      { values: [...values], activeIndex: null, status: 'Not found', message: `Reached null — ${target} is not in the list` },
    ];
  }
  return [
    ...traversalFrames(values, foundIndex, (current, index) => (index === foundIndex ? `curr is ${current} — that's the target` : `curr is ${current} — not ${target}, move to next`)),
    { values: [...values], activeIndex: foundIndex, status: 'Found', found: true, message: `Found ${target} at position ${foundIndex}` },
  ];
}

export function makeDeleteFrames(values: number[], target: number): ListFrame[] {
  if (values.length === 0) return [{ ...idleFrame(values), status: 'Not found', message: 'The list is empty — there is nothing to delete.' }];
  const foundIndex = values.indexOf(target);
  if (foundIndex === -1) {
    return [
      ...traversalFrames(values, null, (current) => `curr is ${current} — not ${target}, move to next`),
      { values: [...values], activeIndex: null, status: 'Not found', message: `Reached null — ${target} is not in the list, nothing deleted` },
    ];
  }
  const nextValues = values.filter((_, index) => index !== foundIndex);
  return [
    ...traversalFrames(values, foundIndex, (current, index) => (index === foundIndex ? `curr is ${current} — that's the node to delete` : `curr is ${current} — not ${target}, move to next`)),
    {
      values: [...values],
      activeIndex: foundIndex,
      status: 'Deleting',
      leaving: true,
      message: foundIndex === 0 ? 'It is the head, so move head to head.next' : `Bypass it: set the previous node's next (${values[foundIndex - 1]}) to curr.next`,
    },
    { values: nextValues, activeIndex: null, status: 'Deleting', message: `Deleted ${target} — the list is one node shorter`, finalValues: nextValues },
  ];
}
