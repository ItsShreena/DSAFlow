import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Link2, ListPlus, Search, Trash2, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_LIST, JAVA_SNIPPET, MAX_NODES, OPERATION_LABELS, idleFrame, makeDeleteFrames, makeInsertHeadFrames, makeInsertTailFrames, makeSearchFrames } from '@/components/visualizer/logic/linked-list';
import type { ListFrame, ListOperation } from '@/components/visualizer/logic/linked-list';

export default function LinkedListVisualizer() {
  const [values, setValues] = useState(INITIAL_LIST);
  const [operation, setOperation] = useState<ListOperation>('insert-head');
  const [frames, setFrames] = useState<ListFrame[]>([idleFrame(INITIAL_LIST)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  // The data as it was when the current run began: what stepping back before the commit frame restores.
  const baseRef = useRef(values);
  useEffect(() => { baseRef.current = values; }, [frames]); // eslint-disable-line react-hooks/exhaustive-deps
  const [inputValue, setInputValue] = useState('30');
  const [notice, setNotice] = useState('');

  const frame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    setValues(committedAtStep(frames, nextStep, baseRef.current, (frame) => frame.finalValues));
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(850));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const runOperation = () => {
    const value = inputValue.trim() === '' ? NaN : Number(inputValue);
    if (!Number.isInteger(value)) { setNotice('Enter a whole number for the node value.'); return; }
    setNotice('');
    const builders: Record<ListOperation, (list: number[], v: number) => ListFrame[]> = {
      'insert-head': makeInsertHeadFrames,
      'insert-tail': makeInsertTailFrames,
      delete: makeDeleteFrames,
      search: makeSearchFrames,
    };
    setFrames(builders[operation](values, value));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setValues([...INITIAL_LIST]);
    setFrames([idleFrame(INITIAL_LIST)]);
    setCurrentStep(0);
    setNotice('');
  };

  const generateRandom = () => {
    const count = 3 + Math.floor(Math.random() * 3);
    const next = Array.from({ length: count }, () => Math.floor(Math.random() * 90) + 1);
    setIsPlaying(false);
    setValues(next);
    setFrames([idleFrame(next)]);
    setCurrentStep(0);
    setNotice('Generated a new list. Choose an operation to explore it.');
  };

  const lastIndex = frame.values.length - 1;
  const OperationIcon = ({ 'insert-head': ListPlus, 'insert-tail': ListPlus, delete: Trash2, search: Search })[operation];

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Linked List Visualizer</h1><p className="page-subtitle">Follow the next-pointers — insert, delete, and search one reference at a time.</p></div>
        <button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random list</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-linked-list-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Memory view</p><h2>Follow the pointers</h2></div><span className="badge badge-teal">{values.length} / {MAX_NODES} nodes</span></div>
            <div className="ll-row" data-testid="stage-linked-list">
              {frame.values.length === 0 ? (
                <div className="stack-empty-state" data-testid="text-linked-list-empty">Empty list — head is null. Insert a node to begin.</div>
              ) : (
                <>
                  {frame.values.map((value, index) => {
                    const isActive = index === frame.activeIndex;
                    return (
                      <div className="ll-item" key={`${index}-${value}`}>
                        <div className="bs-cell-wrap">
                          <div className={`stack-cell bs-cell ${isActive ? 'active' : ''} ${isActive && frame.leaving ? 'leaving' : ''} ${isActive && frame.found ? 'found' : ''}`} data-testid={`ll-node-${index}`}><strong>{value}</strong></div>
                          <div className="bs-pointers">
                            {index === 0 && <span className="bs-pointer">HEAD</span>}
                            {isActive && frame.status === 'Traversing' && <span className="bs-pointer mid">CURR</span>}
                            {index === lastIndex && <span className="bs-pointer">TAIL</span>}
                          </div>
                        </div>
                        <ArrowRight size={16} className="ll-arrow" aria-hidden="true" />
                      </div>
                    );
                  })}
                  <span className="queue-end-label ll-null">NULL</span>
                </>
              )}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Not found' || frame.status === 'Full' ? 'deleted' : frame.status === 'Found' ? 'found' : ''}`} data-testid="status-linked-list-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-linked-list-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the list</h2></div><Link2 size={17} className="muted" /></div>
            <div className="array-operation-tabs" role="group" aria-label="Linked list operations">
              {(Object.keys(OPERATION_LABELS) as ListOperation[]).map((item) => (
                <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} aria-pressed={operation === item} data-testid={`button-linked-list-operation-${item}`}>{OPERATION_LABELS[item]}</button>
              ))}
            </div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">Node value<input className="search-input" type="number" value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-linked-list-value" /></label>
              <button className="button-primary array-run-button" onClick={runOperation} data-testid="button-run-linked-list-operation"><OperationIcon size={14} /> Run {OPERATION_LABELS[operation].toLowerCase()}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-linked-list-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-linked-list-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Nodes linked by reference</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>Each node stores a value and a pointer to the next node. Only the head is known up front, so reaching any other node means walking the chain — but inserting or removing just rewires one or two pointers, with no shifting.</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-linked-list-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Insert at head</span><strong>O(1)</strong></div><div><span>Insert at tail</span><strong>O(n)</strong></div><div><span>Delete by value</span><strong>O(n)</strong></div><div><span>Search</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Keeping a tail pointer would make tail insertion O(1) too.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
