import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Split, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_VALUES, JAVA_SNIPPET, MAX_LENGTH, makeMergeSortFrames, parseArrayInput } from '@/components/visualizer/logic/merge-sort';
import type { MergeFrame } from '@/components/visualizer/logic/merge-sort';

export default function MergeSortVisualizer() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [frames, setFrames] = useState<MergeFrame[]>([makeMergeSortFrames(INITIAL_VALUES)[0]]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  const [inputText, setInputText] = useState(INITIAL_VALUES.join(', '));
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
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(800));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const loadValues = (next: number[], message: string) => {
    setIsPlaying(false);
    setValues(next);
    setFrames([makeMergeSortFrames(next)[0]]);
    setCurrentStep(0);
    setInputText(next.join(', '));
    setNotice(message);
  };

  const run = () => {
    const parsed = parseArrayInput(inputText);
    if (!parsed) { setNotice('Enter whole numbers separated by commas, e.g. 38, 27, 43, 3.'); return; }
    if (parsed.length < 2) { setNotice('Enter at least two numbers to sort.'); return; }
    setNotice(parsed.length === MAX_LENGTH ? `Using the first ${MAX_LENGTH} numbers.` : '');
    setValues(parsed);
    setFrames(makeMergeSortFrames(parsed));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const rewind = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const generateRandom = () => {
    const next = Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 1);
    loadValues(next, 'Generated a new array. Press Run merge sort.');
  };

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Merge Sort Visualizer</h1><p className="page-subtitle">Split, sort, and merge — every comparison and every merged range made visible.</p></div>
        <button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random array</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-merge-sort-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Array</p><h2>Divide, then conquer</h2></div><span className="badge badge-teal">{frame.comparisons} comparison{frame.comparisons === 1 ? '' : 's'}</span></div>
            <div className="bs-row" data-testid="stage-merge-sort">
              {frame.values.map((value, index) => {
                const inRange = frame.lo !== null && frame.hi !== null && index >= frame.lo && index <= frame.hi;
                const side = inRange && frame.mid !== null ? (index <= frame.mid ? 'ms-left' : 'ms-right') : '';
                const dim = frame.status !== 'Ready' && frame.status !== 'Done' && !inRange;
                return (
                  <div className="bs-cell-wrap" key={`${index}-${value}`}>
                    <div className={`stack-cell bs-cell ${dim ? 'discarded' : ''} ${side} ${frame.status === 'Done' ? 'found' : ''}`} data-testid={`ms-cell-${index}`}><strong>{value}</strong></div>
                    <span className="bs-index">{index}</span>
                    <div className="bs-pointers">
                      {index === frame.i && <span className="bs-pointer mid">I</span>}
                      {index === frame.j && <span className="bs-pointer mid">J</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="graph-frontier" data-testid="merge-buffer">
              <span className="queue-end-label">Merge buffer</span>
              {frame.buffer.length === 0 ? <span className="graph-frontier-empty">empty</span> : frame.buffer.map((value, position) => <div className="stack-cell bs-cell graph-chip" key={`${position}-${value}`}><strong>{value}</strong></div>)}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Done' ? 'found' : ''}`} data-testid="status-merge-sort-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={rewind} resetMode="rewind" /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-merge-sort-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose your input</p><h2>Run the sort</h2></div><Split size={17} className="muted" /></div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">Numbers (comma separated, up to {MAX_LENGTH})<input className="search-input" type="text" value={inputText} onChange={(event) => setInputText(event.target.value)} data-testid="input-merge-sort-values" /></label>
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-merge-sort"><Split size={14} /> Run merge sort</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-merge-sort-notice">{notice}</p>}
            <p className="complexity-note" style={{ marginTop: 12 }}>Teal-tinted cells are the left half being merged, amber-tinted cells the right half; I and J mark the next element of each half to compare. Starting array: {values.join(', ')}.</p>
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-merge-sort-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Merge two sorted halves</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>Merge sort keeps cutting the array in half until each piece has one element (already sorted), then merges neighbouring pieces back together by repeatedly taking the smaller front element.</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-merge-sort-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Time (all cases)</span><strong>O(n log n)</strong></div><div><span>Space</span><strong>O(n)</strong></div><div><span>Stable</span><strong>Yes</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Always splits evenly, so the worst case is no worse than the average.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
