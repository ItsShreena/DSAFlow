import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Eye, ListOrdered, LogOut, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_QUEUE, MAX_SIZE, OPERATION_LABELS, idleFrame, makeDequeueFrames, makeEnqueueFrames, makePeekFrames } from '@/components/visualizer/logic/queue';
import type { QueueFrame, QueueOperation } from '@/components/visualizer/logic/queue';

export default function QueueVisualizer() {
  const [values, setValues] = useState(INITIAL_QUEUE);
  const [operation, setOperation] = useState<QueueOperation>('enqueue');
  const [frames, setFrames] = useState<QueueFrame[]>([idleFrame(INITIAL_QUEUE)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  // The data as it was when the current run began: what stepping back before the commit frame restores.
  const baseRef = useRef(values);
  useEffect(() => { baseRef.current = values; }, [frames]); // eslint-disable-line react-hooks/exhaustive-deps
  const [inputValue, setInputValue] = useState('42');
  const [notice, setNotice] = useState('');

  const currentFrame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    setValues(committedAtStep(frames, nextStep, baseRef.current, (frame) => frame.finalValues));
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(780));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const runOperation = () => {
    setNotice('');
    let nextFrames: QueueFrame[] = [];
    if (operation === 'enqueue') {
      const value = inputValue.trim() === '' ? NaN : Number(inputValue);
      if (!Number.isFinite(value) || !Number.isInteger(value)) { setNotice('Enter a whole number to enqueue.'); return; }
      nextFrames = makeEnqueueFrames(values, value);
    } else if (operation === 'dequeue') {
      nextFrames = makeDequeueFrames(values);
    } else {
      nextFrames = makePeekFrames(values);
    }
    setFrames(nextFrames);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setValues([...INITIAL_QUEUE]);
    setFrames([idleFrame(INITIAL_QUEUE)]);
    setCurrentStep(0);
    setNotice('');
  };

  const generateRandom = () => {
    const count = 2 + Math.floor(Math.random() * 3);
    const randomValues = Array.from({ length: count }, () => Math.floor(Math.random() * 90) + 1);
    setIsPlaying(false);
    setValues(randomValues);
    setFrames([idleFrame(randomValues)]);
    setCurrentStep(0);
    setNotice('Generated a new queue. Choose an operation to explore it.');
  };

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Queue Visualizer</h1><p className="page-subtitle">Enqueue and dequeue — watch first-in-first-out order hold the line, one operation at a time.</p></div>
        <button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random queue</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-queue-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Memory view</p><h2>Watch the queue change</h2></div><span className="badge badge-teal">{values.length} / {MAX_SIZE} elements</span></div>
            <div className="queue-stage" data-testid="stage-queue">
              {currentFrame.values.length === 0 ? (
                <div className="stack-empty-state" data-testid="text-queue-empty">Empty queue — enqueue a value to begin.</div>
              ) : (
                <div className="queue-row">
                  <span className="queue-end-label">FRONT</span>
                  {currentFrame.values.map((value, index) => {
                    const isActive = index === currentFrame.activeIndex;
                    return (
                      <div className={`stack-cell queue-cell ${isActive ? 'active' : ''} ${isActive && currentFrame.status === 'Dequeuing' ? 'leaving' : ''}`} key={`${index}-${value}`} data-testid={`queue-cell-${index}`}>
                        <strong>{value}</strong>
                      </div>
                    );
                  })}
                  <span className="queue-end-label">REAR</span>
                </div>
              )}
            </div>
            <div aria-live="polite" className={`array-stage-status ${currentFrame.status === 'Overflow' || currentFrame.status === 'Underflow' ? 'deleted' : ''}`} data-testid="status-queue-action">
              <span className="status-dot" /><strong>{currentFrame.status}</strong><span>{currentFrame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-queue-operation-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the queue</h2></div><ListOrdered size={17} className="muted" /></div>
            <div className="array-operation-tabs tabs-3col" role="group" aria-label="Queue operations">
              {(Object.keys(OPERATION_LABELS) as QueueOperation[]).map((item) => {
                const Icon = ({ enqueue: ListOrdered, dequeue: LogOut, peek: Eye })[item];
                return <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} aria-pressed={operation === item} data-testid={`button-queue-operation-${item}`}><Icon size={14} /> {OPERATION_LABELS[item]}</button>;
              })}
            </div>
            <div className="array-operation-form">
              {operation === 'enqueue' && <label className="visualizer-input-label">Value to enqueue<input className="search-input" type="number" value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-queue-value" /></label>}
              <button className="button-primary array-run-button" onClick={runOperation} data-testid="button-run-queue-operation">{operation === 'enqueue' ? <ListOrdered size={14} /> : operation === 'dequeue' ? <LogOut size={14} /> : <Eye size={14} />} Run {OPERATION_LABELS[operation]}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-queue-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-queue-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>First in, first out</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>A queue always serves whoever has waited longest. Enqueue joins the rear; dequeue removes and returns the front; peek looks at the front without removing it.</p>
          </section>
          <section className="card complexity-card" data-testid="card-queue-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Enqueue</span><strong>O(1)</strong></div><div><span>Dequeue</span><strong>O(1)</strong></div><div><span>Peek</span><strong>O(1)</strong></div><div><span>Search</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> A proper queue (ring buffer or linked list) never shifts elements — only the two ends move.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
