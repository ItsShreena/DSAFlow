import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ListTree, Search, TextCursorInput } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { INITIAL_WORDS, JAVA_SNIPPET, MAX_WORDS, MAX_WORD_LENGTH, OPERATION_LABELS, buildTrie, idleFrame, makeInsertFrames, makeWalkFrames, parseWord } from '@/components/visualizer/logic/trie';
import type { TrieFrame, TrieOperation } from '@/components/visualizer/logic/trie';

export default function TrieVisualizer() {
  const [words, setWords] = useState(INITIAL_WORDS);
  const [operation, setOperation] = useState<TrieOperation>('insert');
  const [frames, setFrames] = useState<TrieFrame[]>([idleFrame(INITIAL_WORDS)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();
  // The data as it was when the current run began: what stepping back before the commit frame restores.
  const baseRef = useRef(words);
  useEffect(() => { baseRef.current = words; }, [frames]); // eslint-disable-line react-hooks/exhaustive-deps
  const [inputValue, setInputValue] = useState('care');
  const [notice, setNotice] = useState('');

  const frame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;
  const trie = useMemo(() => buildTrie(frame.words, frame.extra), [frame.words, frame.extra]);
  const nodeById = useMemo(() => new Map(trie.nodes.map((node) => [node.id, node])), [trie]);

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    setWords(committedAtStep(frames, nextStep, baseRef.current, (frame) => frame.finalWords));
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(850));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const run = () => {
    const word = parseWord(inputValue);
    if (!word) { setNotice(`Enter 1–${MAX_WORD_LENGTH} letters (a–z only).`); return; }
    setNotice('');
    setFrames(operation === 'insert' ? makeInsertFrames(words, word) : makeWalkFrames(words, word, operation));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setWords([...INITIAL_WORDS]);
    setFrames([idleFrame(INITIAL_WORDS)]);
    setCurrentStep(0);
    setNotice('');
  };

  const clearTrie = () => {
    setIsPlaying(false);
    setWords([]);
    setFrames([idleFrame([])]);
    setCurrentStep(0);
    setNotice('Cleared the trie. Insert a word to start building one.');
  };

  const activeIds = new Set(Array.from({ length: frame.active.length + 1 }, (_, k) => frame.active.slice(0, k)));
  const OperationIcon = ({ insert: TextCursorInput, search: Search, prefix: ListTree })[operation];

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Trie Visualizer</h1><p className="page-subtitle">Watch words share prefixes as letters are inserted, searched, and matched by prefix.</p></div>
        <button className="button-secondary" onClick={clearTrie} data-testid="button-clear-trie">Clear trie</button>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-trie-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Prefix tree</p><h2>One letter per edge</h2></div><span className="badge badge-teal">{frame.words.length} / {MAX_WORDS} words</span></div>
            <div className="graph-stage">
              {trie.nodes.length <= 1 ? (
                <div className="stack-empty-state" data-testid="text-trie-empty" style={{ padding: '60px 0' }}>Empty trie — insert a word to begin.</div>
              ) : (
                <svg className="graph-canvas" style={{ minWidth: trie.width }} viewBox={`0 0 ${trie.width} ${trie.height}`} role="img" aria-label="Trie drawn as a tree of letters" data-testid="stage-trie">
                  <g>
                    {trie.nodes.map((node) => {
                      if (node.parent === null) return null;
                      const parent = nodeById.get(node.parent);
                      if (!parent) return null;
                      return <line key={`edge-${node.id}`} className={`graph-edge ${activeIds.has(node.id) && activeIds.has(node.parent) ? 'active' : ''}`} x1={parent.x} y1={parent.y} x2={node.x} y2={node.y} />;
                    })}
                  </g>
                  <g>
                    {trie.nodes.map((node) => {
                      const onPath = activeIds.has(node.id);
                      const state = node.id === frame.active && frame.status !== 'Ready' ? 'current' : onPath && frame.active !== '' ? 'visited' : '';
                      return (
                        <g className={`graph-node trie-node ${state} ${node.parent === null ? 'root' : ''}`} key={node.id || 'root'} transform={`translate(${node.x}, ${node.y})`} data-testid={`trie-node-${node.id || 'root'}`}>
                          {node.isEnd && <circle className="trie-end-ring" r={21} />}
                          <circle r={17} />
                          <text textAnchor="middle" dy={5}>{node.char}</text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              )}
            </div>
            <div className="graph-order" data-testid="trie-words"><span>Stored words</span><strong>{frame.words.length ? [...frame.words].sort().join(', ') : '—'}</strong></div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Not found' || frame.status === 'Full' ? 'deleted' : frame.status === 'Found' || frame.status === 'Marking' ? 'found' : ''}`} data-testid="status-trie-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-trie-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the trie</h2></div><ListTree size={17} className="muted" /></div>
            <div className="array-operation-tabs tabs-3col" role="group" aria-label="Trie operations">
              {(Object.keys(OPERATION_LABELS) as TrieOperation[]).map((item) => (
                <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} aria-pressed={operation === item} data-testid={`button-trie-operation-${item}`}>{OPERATION_LABELS[item]}</button>
              ))}
            </div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">{operation === 'prefix' ? 'Prefix' : 'Word'} (a–z, up to {MAX_WORD_LENGTH})<input className="search-input" type="text" maxLength={MAX_WORD_LENGTH} value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-trie-word" /></label>
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-trie-operation"><OperationIcon size={14} /> Run {OPERATION_LABELS[operation].toLowerCase()}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-trie-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-trie-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>Shared prefixes, shared nodes</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>Each edge is one letter, so words that start the same share their first nodes. A ringed node marks the end of a stored word — which is how "car" can be stored even though "cart" continues past it.</p>
            <pre className="tree-code-example"><code>{JAVA_SNIPPET}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-trie-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Insert (word length L)</span><strong>O(L)</strong></div><div><span>Search</span><strong>O(L)</strong></div><div><span>Prefix search</span><strong>O(L)</strong></div><div><span>Space</span><strong>O(total letters)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Lookup time depends only on the word's length, not on how many words are stored.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
