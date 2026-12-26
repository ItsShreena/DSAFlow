import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Crown, Undo2 } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { JAVA_SNIPPET, SIZES, idleFrame, makeQueensFrames } from '@/components/visualizer/logic/backtracking';
import type { QueensFrame } from '@/components/visualizer/logic/backtracking';

export default function BacktrackingVisualizer() {
  const [size, setSize] = useState(4);
  const [frames, setFrames] = useState<QueensFrame[]>([idleFrame(4)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();

  const frame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(700));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const run = () => {
    setFrames(makeQueensFrames(size));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const rewind = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const chooseSize = (next: number) => {
    setSize(next);
    setFrames([idleFrame(next)]);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Backtracking Visualizer</h1><p className="page-subtitle">Solve N-Queens by trying a choice, hitting a dead end, stepping back, and trying again.</p></div>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-backtracking-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">{frame.size}×{frame.size} board</p><h2>Choose, check, un-choose</h2></div><span className="badge badge-teal">{frame.attempts} tried · {frame.backtracks} backtrack{frame.backtracks === 1 ? '' : 's'}</span></div>
            <div className="queens-board" style={{ gridTemplateColumns: `repeat(${frame.size}, 1fr)` }} role="img" aria-label={`${frame.size} by ${frame.size} chessboard with ${frame.queens.length} queens placed`} data-testid="stage-queens">
              {Array.from({ length: frame.size * frame.size }, (_, index) => {
                const row = Math.floor(index / frame.size);
                const col = index % frame.size;
                const hasQueen = frame.queens[row] === col;
                const isCursor = frame.cursor !== null && frame.cursor[0] === row && frame.cursor[1] === col;
                const isAttacker = frame.attacker !== null && frame.attacker[0] === row && frame.attacker[1] === col;
                const state = [
                  (row + col) % 2 === 1 ? 'dark' : '',
                  isCursor ? (frame.status === 'Conflict' ? 'conflict' : frame.status === 'Backtracking' ? 'backtrack' : 'cursor') : '',
                  isAttacker ? 'attacker' : '',
                  hasQueen && frame.status === 'Solved' ? 'solved' : '',
                ].filter(Boolean).join(' ');
                return (
                  <div className={`queens-cell ${state}`} key={index} data-testid={`queens-cell-${row}-${col}`}>
                    {hasQueen && <Crown size={22} aria-label="queen" />}
                  </div>
                );
              })}
            </div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Conflict' || frame.status === 'No solution' ? 'deleted' : frame.status === 'Solved' ? 'found' : ''}`} data-testid="status-backtracking-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={rewind} resetMode="rewind" /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-backtracking-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose a board size</p><h2>Run the search</h2></div><Undo2 size={17} className="muted" /></div>
            <div className="array-operation-tabs" role="group" aria-label="Board size">
              {SIZES.map((item) => (
                <button className={`array-operation-tab ${size === item ? 'active' : ''}`} onClick={() => chooseSize(item)} key={item} aria-pressed={size === item} data-testid={`button-queens-size-${item}`}>{item} × {item}</button>
              ))}
            </div>
            <div className="array-operation-form">
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-backtracking"><Crown size={14} /> Solve {size}-Queens</button>
            </div>
            <p className="complexity-note" style={{ marginTop: 12 }}>Teal squares are being tried, red squares conflict with a queen that attacks them, and amber squares show where the search is backing up. The 3×3 board has no solution — watch the search exhaust every option.</p>
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-backtracking-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Try, fail, step back</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>Backtracking builds a solution one choice at a time. If a choice leads to a dead end, it undoes that choice and tries the next one — pruning whole branches of possibilities the moment a rule is broken, instead of checking every full arrangement.</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-backtracking-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Worst case</span><strong>O(n!)</strong></div><div><span>Space (recursion)</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Pruning conflicting squares early keeps it far below the n^n raw arrangements.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
