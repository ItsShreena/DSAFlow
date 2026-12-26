import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ScanSearch, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_VALUES, JAVA_SNIPPET, idleFrame, makeBinarySearchFrames, randomSortedValues } from '@/components/visualizer/logic/binary-search';
import type { SearchFrame } from '@/components/visualizer/logic/binary-search';

export default function BinarySearchVisualizer() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [frames, setFrames] = useState<SearchFrame[]>([idleFrame(INITIAL_VALUES.length)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  const [target, setTarget] = useState('42');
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

  const runSearch = () => {
    const value = target.trim() === '' ? NaN : Number(target);
    if (!Number.isInteger(value)) { setNotice('Enter a whole number to search for.'); return; }
    setNotice('');
    setFrames(makeBinarySearchFrames(values, value));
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
    setNotice('Generated a new sorted array. Pick a target and run the search.');
    setTarget(String(next[Math.floor(next.length / 2)]));
  };

  const iterations = frames.filter((item) => item.status === 'Checking').length;

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Binary Search Visualizer</h1><p className="page-subtitle">Watch a sorted search space shrink by half with every comparison.</p></div>
        <button className="button-secondary" onClick={generateArray} data-testid="button-generate-sorted"><Zap size={14} /> Generate sorted array</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-binary-search-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Search space</p><h2>Halve it, again and again</h2></div><span className="badge badge-teal">{values.length} sorted elements</span></div>
            <div className="bs-row" data-testid="stage-binary-search">
              {values.map((value, index) => {
                const inRange = frame.low !== null && frame.high !== null && index >= frame.low && index <= frame.high;
                const isMid = index === frame.mid;
                const isFound = index === frame.foundIndex;
                return (
                  <div className="bs-cell-wrap" key={`${index}-${value}`}>
                    <div className={`stack-cell bs-cell ${inRange ? '' : 'discarded'} ${isMid ? 'active' : ''} ${isFound ? 'found' : ''}`} data-testid={`bs-cell-${index}`}><strong>{value}</strong></div>
                    <span className="bs-index">{index}</span>
                    <div className="bs-pointers">
                      {index === frame.low && <span className="bs-pointer">L</span>}
                      {isMid && <span className="bs-pointer mid">M</span>}
                      {index === frame.high && <span className="bs-pointer">H</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Not found' ? 'deleted' : frame.status === 'Found' ? 'found' : ''}`} data-testid="status-binary-search-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={rewind} resetMode="rewind" /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-binary-search-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose a target</p><h2>Run the search</h2></div><ScanSearch size={17} className="muted" /></div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">Target value<input className="search-input" type="number" value={target} onChange={(event) => setTarget(event.target.value)} data-testid="input-binary-search-target" /></label>
              <button className="button-primary array-run-button" onClick={runSearch} data-testid="button-run-binary-search"><ScanSearch size={14} /> Run search</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-binary-search-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-binary-search-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Discard half every step</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>L, M, and H mark the low, middle, and high pointers. Because the array is sorted, comparing the middle value to the target tells you which half cannot contain it — so that half is discarded. {iterations > 0 ? `This search has needed ${iterations} comparison${iterations === 1 ? '' : 's'} so far.` : ''}</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-binary-search-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Time</span><strong>O(log n)</strong></div><div><span>Space</span><strong>O(1)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Requires a sorted array — doubling the input adds just one more comparison.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
