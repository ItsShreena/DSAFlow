import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, GitBranch, ListTree, Plus, Search, Shuffle, Trash2 } from 'lucide-react';
import { Link } from 'wouter';
import { TreeCanvas } from '@/components/visualizer/tree-canvas';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { createTree, deleteNode, getTraversal, insertNode, parseTreeInput, searchPath, type BinaryTreeNode, type TreeTraversal } from '@/components/visualizer/tree-utils';

type TreeFrame = {
  activeId: string | null;
  visitedIds: string[];
  sequence: number[];
  message: string;
  currentNode: number | null;
  finalRoot?: BinaryTreeNode | null;
};

type TreeAction = 'search' | 'insert' | 'delete' | TreeTraversal;

const INITIAL_VALUES = [10, 5, 15, 2, 7, 12, 20];
const traversalLabels: Record<TreeTraversal, string> = { preorder: 'Preorder', inorder: 'Inorder', postorder: 'Postorder', levelorder: 'Level Order / BFS' };
const codeSnippets: Record<TreeTraversal, string> = {
  preorder: 'preorder(node)\\n  if node is null: return\\n  visit(node)\\n  preorder(node.left)\\n  preorder(node.right)',
  inorder: 'inorder(node)\\n  if node is null: return\\n  inorder(node.left)\\n  visit(node)\\n  inorder(node.right)',
  postorder: 'postorder(node)\\n  if node is null: return\\n  postorder(node.left)\\n  postorder(node.right)\\n  visit(node)',
  levelorder: 'queue = [root]\\nwhile queue is not empty:\\n  node = queue.removeFront()\\n  visit(node)\\n  queue.add(node.left)\\n  queue.add(node.right)',
};

const idleFrame = (root: BinaryTreeNode | null): TreeFrame => ({ activeId: null, visitedIds: [], sequence: [], currentNode: null, message: root ? 'Choose a traversal or operation to begin.' : 'Create a tree to begin visualizing.' });

function makeTraversalFrames(root: BinaryTreeNode | null, traversal: TreeTraversal): TreeFrame[] {
  const nodes = getTraversal(root, traversal);
  const frames: TreeFrame[] = [idleFrame(root)];
  nodes.forEach((node, index) => {
    const sequence = nodes.slice(0, index + 1).map((item) => item.value);
    const parentText = index === 0 ? 'root' : index < nodes.length && traversal === 'levelorder' ? 'next queue item' : 'next node';
    frames.push({ activeId: node.id, visitedIds: sequence.length > 1 ? nodes.slice(0, index).map((item) => item.id) : [], sequence, currentNode: node.value, message: `Step ${index + 1}: Visit ${parentText} ${node.value}` });
  });
  return frames;
}

function makeSearchFrames(root: BinaryTreeNode | null, target: number): TreeFrame[] {
  const path = searchPath(root, target);
  const frames: TreeFrame[] = [idleFrame(root)];
  path.forEach((node, index) => frames.push({ activeId: node.id, visitedIds: path.slice(0, index).map((item) => item.id), sequence: path.slice(0, index + 1).map((item) => item.value), currentNode: node.value, message: node.value === target ? `Found ${target} at node ${node.value}` : `Compare ${target} with node ${node.value}` }));
  if (!path.length || path[path.length - 1].value !== target) frames.push({ activeId: null, visitedIds: path.map((node) => node.id), sequence: path.map((node) => node.value), currentNode: null, message: `${target} is not in this tree` });
  return frames;
}

function operationFrames(root: BinaryTreeNode | null, action: Exclude<TreeAction, TreeTraversal>, value: number): TreeFrame[] {
  const path = searchPath(root, value);
  const base = path.map((node) => node.id);
  const found = path[path.length - 1]?.value === value;
  const finalRoot = action === 'insert' ? insertNode(root, value) : action === 'delete' ? deleteNode(root, value) : root;
  const frames: TreeFrame[] = [idleFrame(root)];
  path.forEach((node, index) => frames.push({ activeId: node.id, visitedIds: path.slice(0, index).map((item) => item.id), sequence: path.slice(0, index + 1).map((item) => item.value), currentNode: node.value, message: `Compare ${value} with node ${node.value}` }));
  if (action === 'search') {
    frames.push({ activeId: found ? path[path.length - 1].id : null, visitedIds: base, sequence: path.map((node) => node.value), currentNode: found ? value : null, message: found ? `Found ${value}` : `${value} is not in this tree` });
  } else if (action === 'insert') {
    frames.push({ activeId: found ? path[path.length - 1].id : null, visitedIds: base, sequence: path.map((node) => node.value), currentNode: found ? value : null, message: found ? `${value} already exists` : `Insert ${value} in the correct position`, finalRoot: found ? root : finalRoot });
  } else {
    frames.push({ activeId: found ? path[path.length - 1].id : null, visitedIds: base, sequence: path.map((node) => node.value), currentNode: found ? value : null, message: found ? `Remove ${value} and reconnect its children` : `${value} is not in this tree`, finalRoot: found ? finalRoot : root });
  }
  return frames;
}

export default function BinaryTreeVisualizer() {
  const [root, setRoot] = useState<BinaryTreeNode | null>(() => createTree(INITIAL_VALUES));
  const [treeInput, setTreeInput] = useState(INITIAL_VALUES.join(', '));
  const [operation, setOperation] = useState<TreeAction>('preorder');
  const [traversal, setTraversal] = useState<TreeTraversal>('preorder');
  const [valueInput, setValueInput] = useState('8');
  const [frames, setFrames] = useState<TreeFrame[]>(() => makeTraversalFrames(createTree(INITIAL_VALUES), 'preorder'));
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [notice, setNotice] = useState('');

  const currentFrame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;
  const operationIcon = useMemo(() => ({ search: Search, insert: Plus, delete: Trash2 }[operation as 'search' | 'insert' | 'delete'] ?? GitBranch), [operation]);
  const runFrames = (nextFrames: TreeFrame[]) => { setFrames(nextFrames); setCurrentStep(0); setIsPlaying(false); setNotice(''); };
  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    const nextFrame = frames[nextStep];
    setCurrentStep(nextStep);
    if (nextFrame.finalRoot !== undefined) setRoot(nextFrame.finalRoot);
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), 820);
    return () => window.clearInterval(timer);
  }, [currentStep, frames, isPlaying]);

  const chooseTraversal = (nextTraversal: TreeTraversal) => {
    setTraversal(nextTraversal);
    setOperation(nextTraversal);
    runFrames(makeTraversalFrames(root, nextTraversal));
  };

  const runOperation = () => {
    const value = valueInput.trim() === '' ? NaN : Number(valueInput);
    if (!Number.isInteger(value)) { setNotice('Enter a whole-number node value.'); return; }
    if (operation === 'preorder' || operation === 'inorder' || operation === 'postorder' || operation === 'levelorder') return;
    runFrames(operation === 'search' ? makeSearchFrames(root, value) : operationFrames(root, operation, value));
  };

  const createFromInput = () => {
    const values = parseTreeInput(treeInput);
    if (!values.length) { setNotice('Enter comma-separated numbers to create a tree.'); return; }
    const nextRoot = createTree(values);
    setRoot(nextRoot);
    runFrames(makeTraversalFrames(nextRoot, traversal));
  };

  const resetTree = () => {
    const nextRoot = createTree(INITIAL_VALUES);
    setRoot(nextRoot);
    setTreeInput(INITIAL_VALUES.join(', '));
    runFrames(makeTraversalFrames(nextRoot, traversal));
  };

  const randomTree = () => {
    const values = Array.from({ length: 7 }, () => Math.floor(Math.random() * 29) + 1);
    const nextRoot = createTree(values);
    setRoot(nextRoot);
    setTreeInput(values.join(', '));
    runFrames(makeTraversalFrames(nextRoot, traversal));
  };

  const resetPlayback = () => { setIsPlaying(false); setCurrentStep(0); };
  const traversalActive = operation === 'preorder' || operation === 'inorder' || operation === 'postorder' || operation === 'levelorder';

  return (
    <div className="page-content tree-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading tree-visualizer-heading"><div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Binary Tree Visualizer</h1><p className="page-subtitle">Build a binary search tree and watch each traversal visit one node at a time.</p></div><div className="tree-heading-actions"><button className="button-secondary" onClick={randomTree} data-testid="button-random-tree"><Shuffle size={14} /> Random tree</button><button className="button-secondary" onClick={resetTree} data-testid="button-reset-tree"><GitBranch size={14} /> Reset tree</button></div></div>

      <section className="card tree-builder-card" data-testid="card-tree-builder">
        <div className="visualizer-card-heading"><div><p className="eyebrow">Tree input</p><h2>Create a tree from values</h2></div><span className="badge badge-teal">BST rules</span></div>
        <div className="tree-builder-form"><label className="visualizer-input-label">Comma-separated values<input className="search-input" value={treeInput} onChange={(event) => setTreeInput(event.target.value)} placeholder="10, 5, 15, 2, 7" data-testid="input-tree-values" /></label><button className="button-primary" onClick={createFromInput} data-testid="button-create-tree"><ListTree size={14} /> Create tree</button></div>
        <p className="tree-helper-text">Values are inserted from left to right using binary search tree rules: smaller values go left, larger values go right.</p>
        {notice && <p className="visualizer-notice" data-testid="status-tree-notice">{notice}</p>}
      </section>

      <div className="tree-visualizer-layout">
        <main className="tree-visualizer-main">
          <section className="card tree-canvas-card" data-testid="card-tree-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Tree structure</p><h2>Follow the connections</h2></div><span className="badge badge-teal">{root ? '7 nodes max view' : 'Empty tree'}</span></div>
            <TreeCanvas root={root} activeId={currentFrame.activeId} visitedIds={currentFrame.visitedIds} />
            <div className={`tree-stage-status ${currentFrame.currentNode !== null ? 'has-current' : ''}`} data-testid="status-tree-operation"><span className="status-dot" /><strong>{currentFrame.currentNode !== null ? `Current node ${currentFrame.currentNode}` : 'Ready'}</strong><span>{currentFrame.message}</span></div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onReset={resetPlayback} /></div>
          </section>

          <section className="card tree-controls-card" data-testid="card-tree-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Explore the model</p><h2>Operations and traversals</h2></div><GitBranch size={17} className="muted" /></div>
            <div className="tree-control-section"><span className="tree-control-label">Operations</span><div className="tree-operation-tabs" role="tablist" aria-label="Tree operations">{(['insert', 'search', 'delete'] as const).map((item) => { const Icon = ({ insert: Plus, search: Search, delete: Trash2 })[item]; return <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} role="tab" aria-selected={operation === item} data-testid={`button-tree-operation-${item}`}><Icon size={14} /> {item[0].toUpperCase() + item.slice(1)}</button>; })}</div></div>
            <div className="tree-control-section"><span className="tree-control-label">Traversals</span><div className="tree-traversal-tabs" role="tablist" aria-label="Tree traversals">{(Object.keys(traversalLabels) as TreeTraversal[]).map((item) => <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => chooseTraversal(item)} key={item} role="tab" aria-selected={operation === item} data-testid={`button-tree-traversal-${item}`}>{traversalLabels[item]}</button>)}</div></div>
            {!traversalActive && <div className="array-operation-form tree-operation-form"><label className="visualizer-input-label">Node value<input className="search-input" type="number" value={valueInput} onChange={(event) => setValueInput(event.target.value)} data-testid="input-tree-operation-value" /></label><button className="button-primary array-run-button" onClick={runOperation} data-testid="button-run-tree-operation">{(() => { const Icon = operationIcon; return <Icon size={14} />; })()} Run {operation}</button></div>}
          </section>
        </main>

        <aside className="tree-visualizer-sidebar">
          <section className="card tree-explanation-card" data-testid="card-tree-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Step by step</p><h2>{traversalActive ? `${traversalLabels[traversal]} Traversal` : `${operation[0].toUpperCase()}${operation.slice(1)} walkthrough`}</h2></div><GitBranch size={17} className="muted" /></div>
            <div className="tree-current-node"><span>Current node</span><strong>{currentFrame.currentNode ?? '—'}</strong></div>
            <div className="tree-sequence"><span>Traversal so far</span><strong>{currentFrame.sequence.length ? currentFrame.sequence.join(' → ') : '—'}</strong></div>
            <div className="tree-explanation-list">{frames.slice(0, currentStep + 1).map((frame, index) => <div className={`tree-explanation-step ${index === currentStep ? 'current' : ''}`} key={`${frame.message}-${index}`}><span>{index + 1}</span><p>{frame.message}</p></div>)}</div>
          </section>

          <section className="card tree-complexity-card" data-testid="card-tree-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Search</span><strong>O(h)</strong></div><div><span>Insert</span><strong>O(h)</strong></div><div><span>Delete</span><strong>O(h)</strong></div><div><span>Traversal</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> h is the tree height; a balanced tree keeps h close to log n.</p>
          </section>

          <section className="card tree-code-card" data-testid="card-tree-code">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Interview pattern</p><h2>{traversalLabels[traversal]} pseudocode</h2></div></div>
            <pre className="tree-code-example"><code>{codeSnippets[traversal].replaceAll('\\n', '\n')}</code></pre>
          </section>
        </aside>
      </div>

      <section className="card tree-happening-card" data-testid="card-what-is-happening">
        <div className="tree-happening-icon"><GitBranch size={19} /></div>
        <div><p className="eyebrow">What is happening?</p><h2>{traversalActive ? 'A traversal is choosing the next node by a rule.' : 'The tree keeps smaller values left and larger values right.'}</h2><p>{traversalActive ? 'The highlighted circle is the node being visited now. The sequence records completed visits, while the playback controls let you pause and inspect every decision.' : 'Because this is a binary search tree, every search can compare the target with the current node and discard one entire side of the tree.'}</p></div>
      </section>
    </div>
  );
}