import { useEffect, useState } from 'react';
import { ArrowLeft, Check, MoveHorizontal, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_VALUES, JAVA_SNIPPET, idleFrame, makeTwoPointerFrames, randomSortedValues } from '@/components/visualizer/logic/two-pointers';
import type { PointerFrame } from '@/components/visualizer/logic/two-pointers';

export default function TwoPointersVisualizer() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [frames, setFrames] = useState<PointerFrame[]>([idleFrame(INITIAL_VALUES.length)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  const [target, setTarget] = useState('25');
  const [notice, setNotice] = useState('');

  const frame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(900));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const run = () => {
    const value = target.trim() === '' ? NaN : Number(target);
    if (!Number.isInteger(value)) { setNotice('Enter a whole number as the target sum.'); return; }
    setNotice('');
    setFrames(makeTwoPointerFrames(values, value));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const rewind = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const generateArray = () => {
    const next = randomSortedValues();
    setIsPlaying(false);
    setValues(next);
    setFrames([idleFrame(next.length)]);
    setCurrentStep(0);
    setNotice('Generated a new sorted array. Pick a target sum and run it.');
    setTarget(String(next[1] + next[next.length - 2]));
  };

  const steps = frames.filter((item) => item.status === 'Comparing').length;

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Two Pointer Visualizer</h1><p className="page-subtitle">Watch left and right pointers close in on a pair that adds up to the target.</p></div>
        <button className="button-secondary" onClick={generateArray} data-testid="button-generate-sorted"><Zap size={14} /> Generate sorted array</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-two-pointers-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Sorted array</p><h2>Squeeze from both ends</h2></div><span className="badge badge-teal">{values.length} elements</span></div>
            <div className="bs-row" data-testid="stage-two-pointers">
              {values.map((value, index) => {
                const inRange = frame.left !== null && frame.right !== null && index >= frame.left && index <= frame.right;
                const isFound = frame.foundPair !== null && (index === frame.foundPair[0] || index === frame.foundPair[1]);
                const isPointer = index === frame.left || index === frame.right;
                return (
                  <div className="bs-cell-wrap" key={`${index}-${value}`}>
                    <div className={`stack-cell bs-cell ${inRange || frame.status === 'Ready' ? '' : 'discarded'} ${isPointer && !isFound ? 'active' : ''} ${isFound ? 'found' : ''}`} data-testid={`tp-cell-${index}`}><strong>{value}</strong></div>
                    <span className="bs-index">{index}</span>
                    <div className="bs-pointers">
                      {index === frame.left && <span className="bs-pointer mid">LEFT</span>}
                      {index === frame.right && <span className="bs-pointer mid">RIGHT</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Not found' ? 'deleted' : frame.status === 'Found' ? 'found' : ''}`} data-testid="status-two-pointers-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={rewind} resetMode="rewind" /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-two-pointers-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose a target</p><h2>Find the pair</h2></div><MoveHorizontal size={17} className="muted" /></div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">Target sum<input className="search-input" type="number" value={target} onChange={(event) => setTarget(event.target.value)} data-testid="input-two-pointers-target" /></label>
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-two-pointers"><MoveHorizontal size={14} /> Run two pointers</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-two-pointers-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-two-pointers-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>One pass, no nested loops</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>Because the array is sorted, a too-small sum can only be fixed by moving the left pointer up, and a too-big sum only by moving the right pointer down — so every step safely rules out an element. {steps > 0 ? `This run has made ${steps} comparison${steps === 1 ? '' : 's'}.` : ''}</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-two-pointers-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Time</span><strong>O(n)</strong></div><div><span>Space</span><strong>O(1)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> A brute-force check of every pair would be O(n²).</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
