import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Eye, Layers, RotateCcw, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_STACK, MAX_SIZE, OPERATION_LABELS, idleFrame, makePeekFrames, makePopFrames, makePushFrames } from '@/components/visualizer/logic/stack';
import type { StackFrame, StackOperation } from '@/components/visualizer/logic/stack';

export default function StackVisualizer() {
  const [values, setValues] = useState(INITIAL_STACK);
  const [operation, setOperation] = useState<StackOperation>('push');
  const [frames, setFrames] = useState<StackFrame[]>([idleFrame(INITIAL_STACK)]);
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
    let nextFrames: StackFrame[] = [];
    if (operation === 'push') {
      const value = inputValue.trim() === '' ? NaN : Number(inputValue);
      if (!Number.isFinite(value) || !Number.isInteger(value)) { setNotice('Enter a whole number to push.'); return; }
      nextFrames = makePushFrames(values, value);
    } else if (operation === 'pop') {
      nextFrames = makePopFrames(values);
    } else {
      nextFrames = makePeekFrames(values);
    }
    setFrames(nextFrames);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setValues([...INITIAL_STACK]);
    setFrames([idleFrame(INITIAL_STACK)]);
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
    setNotice('Generated a new stack. Choose an operation to explore it.');
  };

  const displayValues = [...currentFrame.values].reverse(); // top first, for top-to-bottom rendering

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Stack Visualizer</h1><p className="page-subtitle">Push, pop, and peek — watch last-in-first-out order hold up, one operation at a time.</p></div>
        <button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random stack</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-stack-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Memory view</p><h2>Watch the stack change</h2></div><span className="badge badge-teal">{values.length} / {MAX_SIZE} elements</span></div>
            <div className="stack-stage" data-testid="stage-stack">
              {displayValues.length === 0 ? (
                <div className="stack-empty-state" data-testid="text-stack-empty">Empty stack — push a value to begin.</div>
              ) : (
                <div className="stack-column">
                  {displayValues.map((value, displayIndex) => {
                    const realIndex = currentFrame.values.length - 1 - displayIndex;
                    const isTop = displayIndex === 0;
                    const isActive = realIndex === currentFrame.activeIndex;
                    return (
                      <div className={`stack-cell ${isActive ? 'active' : ''} ${isActive && (currentFrame.status === 'Popping' || currentFrame.status === 'Popped') ? 'leaving' : ''}`} key={`${realIndex}-${value}`} data-testid={`stack-cell-${realIndex}`}>
                        {isTop && <span className="stack-top-tag">TOP</span>}
                        <strong>{value}</strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div aria-live="polite" className={`array-stage-status ${currentFrame.status === 'Overflow' || currentFrame.status === 'Underflow' ? 'deleted' : ''}`} data-testid="status-stack-action">
              <span className="status-dot" /><strong>{currentFrame.status}</strong><span>{currentFrame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-stack-operation-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the stack</h2></div><Layers size={17} className="muted" /></div>
            <div className="array-operation-tabs tabs-3col" role="group" aria-label="Stack operations">
              {(Object.keys(OPERATION_LABELS) as StackOperation[]).map((item) => {
                const Icon = ({ push: Layers, pop: RotateCcw, peek: Eye })[item];
                return <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} aria-pressed={operation === item} data-testid={`button-stack-operation-${item}`}><Icon size={14} /> {OPERATION_LABELS[item]}</button>;
              })}
            </div>
            <div className="array-operation-form">
              {operation === 'push' && <label className="visualizer-input-label">Value to push<input className="search-input" type="number" value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-stack-value" /></label>}
              <button className="button-primary array-run-button" onClick={runOperation} data-testid="button-run-stack-operation">{operation === 'push' ? <Layers size={14} /> : operation === 'pop' ? <RotateCcw size={14} /> : <Eye size={14} />} Run {OPERATION_LABELS[operation]}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-stack-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-stack-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Last in, first out</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>A stack only ever exposes its top element. Push adds a new top; pop removes and returns the current top; peek looks without removing.</p>
          </section>
          <section className="card complexity-card" data-testid="card-stack-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Push</span><strong>O(1)</strong></div><div><span>Pop</span><strong>O(1)</strong></div><div><span>Peek</span><strong>O(1)</strong></div><div><span>Search</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Every stack operation touches only the top — no shifting required.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
