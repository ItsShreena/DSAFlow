import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpFromLine, Check, Layers, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_HEAP, JAVA_SNIPPET, MAX_SIZE, OPERATION_LABELS, idleFrame, makeExtractFrames, makeInsertFrames, nodePosition, randomHeap } from '@/components/visualizer/logic/heap';
import type { HeapFrame, HeapOperation } from '@/components/visualizer/logic/heap';

export default function HeapVisualizer() {
  const [values, setValues] = useState(INITIAL_HEAP);
  const [operation, setOperation] = useState<HeapOperation>('insert');
  const [frames, setFrames] = useState<HeapFrame[]>([idleFrame(INITIAL_HEAP)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  // The data as it was when the current run began: what stepping back before the commit frame restores.
  const baseRef = useRef(values);
  useEffect(() => { baseRef.current = values; }, [frames]); // eslint-disable-line react-hooks/exhaustive-deps
  const [inputValue, setInputValue] = useState('2');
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
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(900));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const run = () => {
    let nextFrames: HeapFrame[];
    if (operation === 'insert') {
      const value = inputValue.trim() === '' ? NaN : Number(inputValue);
      if (!Number.isInteger(value)) { setNotice('Enter a whole number to insert.'); return; }
      nextFrames = makeInsertFrames(values, value);
    } else {
      nextFrames = makeExtractFrames(values);
    }
    setNotice('');
    setFrames(nextFrames);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setValues([...INITIAL_HEAP]);
    setFrames([idleFrame(INITIAL_HEAP)]);
    setCurrentStep(0);
    setNotice('');
  };

  const generateRandom = () => {
    const next = randomHeap();
    setIsPlaying(false);
    setValues(next);
    setFrames([idleFrame(next)]);
    setCurrentStep(0);
    setNotice('Generated a new valid min-heap. Choose an operation.');
  };

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Heap Visualizer</h1><p className="page-subtitle">A min-heap as both a tree and an array — watch values sift up and down to keep the smallest on top.</p></div>
        <button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random heap</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-heap-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Min-heap</p><h2>Smallest value on top</h2></div><span className="badge badge-teal">{frame.values.length} / {MAX_SIZE} values</span></div>
            <div className="graph-stage">
              {frame.values.length === 0 ? (
                <div className="stack-empty-state" data-testid="text-heap-empty" style={{ padding: '60px 0' }}>Empty heap — insert a value to begin.</div>
              ) : (
                <svg className="graph-canvas" viewBox="0 0 560 290" role="img" aria-label="Min-heap drawn as a binary tree" data-testid="stage-heap">
                  <g>
                    {frame.values.map((_, index) => {
                      if (index === 0) return null;
                      const parent = Math.floor((index - 1) / 2);
                      const from = nodePosition(parent);
                      const to = nodePosition(index);
                      return <line key={`edge-${index}`} className={`graph-edge ${frame.active.includes(index) && frame.active.includes(parent) ? 'active' : ''}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
                    })}
                  </g>
                  <g>
                    {frame.values.map((value, index) => {
                      const { x, y } = nodePosition(index);
                      const state = frame.active.includes(index) ? (frame.status === 'Swapping' || frame.status === 'Settled' ? 'current' : 'frontier') : index === 0 ? 'visited' : '';
                      return (
                        <g className={`graph-node ${state}`} key={`${index}-${value}`} transform={`translate(${x}, ${y})`} data-testid={`heap-node-${index}`}>
                          <circle r={22} />
                          <text textAnchor="middle" dy={5}>{value}</text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              )}
            </div>
            <div className="bs-row" data-testid="heap-array">
              {frame.values.map((value, index) => (
                <div className="bs-cell-wrap" key={`${index}-${value}`}>
                  <div className={`stack-cell bs-cell ${frame.active.includes(index) ? 'active' : ''}`}><strong>{value}</strong></div>
                  <span className="bs-index">{index}</span>
                </div>
              ))}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Underflow' || frame.status === 'Full' ? 'deleted' : frame.status === 'Settled' ? 'found' : ''}`} data-testid="status-heap-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-heap-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the heap</h2></div><Layers size={17} className="muted" /></div>
            <div className="array-operation-tabs tabs-2col" role="group" aria-label="Heap operations">
              {(Object.keys(OPERATION_LABELS) as HeapOperation[]).map((item) => (
                <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} aria-pressed={operation === item} data-testid={`button-heap-operation-${item}`}>{OPERATION_LABELS[item]}</button>
              ))}
            </div>
            <div className="array-operation-form">
              {operation === 'insert' && <label className="visualizer-input-label">Value to insert<input className="search-input" type="number" value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-heap-value" /></label>}
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-heap-operation"><ArrowUpFromLine size={14} /> Run {OPERATION_LABELS[operation].toLowerCase()}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-heap-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-heap-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Parent ≤ children, always</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>A min-heap is a complete binary tree stored in an array: the children of index i live at 2i+1 and 2i+2. Inserting adds at the end and sifts <em>up</em>; extracting the minimum moves the last value to the root and sifts it <em>down</em>.</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-heap-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Peek min</span><strong>O(1)</strong></div><div><span>Insert</span><strong>O(log n)</strong></div><div><span>Extract min</span><strong>O(log n)</strong></div><div><span>Build from n items</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> The tree is only ever log₂ n levels tall, so each sift is short.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
