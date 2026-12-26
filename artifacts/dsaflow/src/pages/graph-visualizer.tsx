import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, GitBranch, Play } from 'lucide-react';
import { Link } from 'wouter';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import { committedAtStep, useVisualizerSpeed } from '@/components/visualizer/playback';
import { ALGORITHM_LABELS, EDGES, NODES, SNIPPETS, idleFrame, makeBfsFrames, makeDfsFrames, name } from '@/components/visualizer/logic/graph';
import type { Algorithm, GraphFrame } from '@/components/visualizer/logic/graph';

export default function GraphVisualizer() {
  const [algorithm, setAlgorithm] = useState<Algorithm>('bfs');
  const [start, setStart] = useState(0);
  const [frames, setFrames] = useState<GraphFrame[]>([idleFrame()]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const speed = useVisualizerSpeed();

  const frame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;
  const frontierLabel = algorithm === 'bfs' ? 'Queue (front → back)' : 'Stack (top → bottom)';

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    setCurrentStep(nextStep);
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), speed.scale(950));
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, frames, isPlaying, speed.value]);

  const run = () => {
    setFrames(algorithm === 'bfs' ? makeBfsFrames(start) : makeDfsFrames(start));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const rewind = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const chooseAlgorithm = (next: Algorithm) => {
    setAlgorithm(next);
    setFrames([idleFrame()]);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const edgeSet = useMemo(() => new Set(frame.edge ? [`${frame.edge[0]}-${frame.edge[1]}`, `${frame.edge[1]}-${frame.edge[0]}`] : []), [frame.edge]);

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading">
        <div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Graph Traversal Visualizer</h1><p className="page-subtitle">See how BFS explores layer by layer and DFS dives deep before backing up.</p></div>
      </div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-graph-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Graph</p><h2>Watch the traversal spread</h2></div><span className="badge badge-teal">{NODES.length} nodes · {EDGES.length} edges</span></div>
            <div className="graph-stage">
              <svg className="graph-canvas" viewBox="0 0 560 280" role="img" aria-label="Graph with seven nodes" data-testid="stage-graph">
                <g>
                  {EDGES.map(([a, b]) => (
                    <line key={`${a}-${b}`} className={`graph-edge ${edgeSet.has(`${a}-${b}`) ? 'active' : ''}`} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} />
                  ))}
                </g>
                <g>
                  {NODES.map((node, index) => {
                    const state = index === frame.current ? 'current' : frame.visited.includes(index) ? 'visited' : frame.frontier.includes(index) ? 'frontier' : '';
                    return (
                      <g className={`graph-node ${state}`} key={node.label} transform={`translate(${node.x}, ${node.y})`} data-testid={`graph-node-${node.label}`}>
                        <circle r={22} />
                        <text textAnchor="middle" dy={5}>{node.label}</text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
            <div className="graph-frontier" data-testid="graph-frontier">
              <span className="queue-end-label">{frontierLabel}</span>
              {frame.frontier.length === 0 ? <span className="graph-frontier-empty">empty</span> : frame.frontier.map((nodeIndex, position) => <div className="stack-cell bs-cell graph-chip" key={`${position}-${nodeIndex}`}><strong>{name(nodeIndex)}</strong></div>)}
            </div>
            <div className="graph-order" data-testid="graph-order"><span>Visit order</span><strong>{frame.visited.length ? frame.visited.map(name).join(' → ') : '—'}</strong></div>
            <div aria-live="polite" className={`array-stage-status ${frame.status === 'Done' ? 'found' : ''}`} data-testid="status-graph-action">
              <span className="status-dot" /><strong>{frame.status}</strong><span>{frame.message}</span>
            </div>
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onPrev={() => { setIsPlaying(false); advanceTo(currentStep - 1); }} canPrev={currentStep > 0} speed={speed.value} onSpeedChange={speed.set} onReset={rewind} resetMode="rewind" /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-graph-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an algorithm</p><h2>Run a traversal</h2></div><GitBranch size={17} className="muted" /></div>
            <div className="array-operation-tabs tabs-2col" role="group" aria-label="Traversal algorithm">
              {(Object.keys(ALGORITHM_LABELS) as Algorithm[]).map((item) => (
                <button className={`array-operation-tab ${algorithm === item ? 'active' : ''}`} onClick={() => chooseAlgorithm(item)} key={item} aria-pressed={algorithm === item} data-testid={`button-graph-algorithm-${item}`}>{ALGORITHM_LABELS[item]}</button>
              ))}
            </div>
            <div className="array-operation-form">
              <label className="visualizer-input-label">Start node
                <select className="select-input graph-start-select" value={start} onChange={(event) => { setStart(Number(event.target.value)); setFrames([idleFrame()]); setCurrentStep(0); setIsPlaying(false); }} data-testid="select-graph-start">
                  {NODES.map((node, index) => <option value={index} key={node.label}>{node.label}</option>)}
                </select>
              </label>
              <button className="button-primary array-run-button" onClick={run} data-testid="button-run-graph"><Play size={14} /> Run traversal</button>
            </div>
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <section className="card visualizer-explanation-card" data-testid="card-graph-explanation">
            <div className="visualizer-card-heading"><div><p className="eyebrow">What is happening</p><h2>{algorithm === 'bfs' ? 'Nearest nodes first' : 'Deepest path first'}</h2></div></div>
            <p className="complexity-note" style={{ marginTop: 0 }}>
              {algorithm === 'bfs'
                ? 'BFS keeps a queue: every node is discovered once, and nodes are visited in order of their distance from the start — so it finds shortest paths in an unweighted graph.'
                : 'DFS keeps a stack: it follows one path as deep as it can, then backs up to the most recent unexplored branch — useful for connectivity, cycles, and path exploration.'}
            </p>
            <pre className="tree-code-example"><code>{SNIPPETS[algorithm]}</code></pre>
          </section>
          <section className="card complexity-card" data-testid="card-graph-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Time</span><strong>O(V + E)</strong></div><div><span>Space</span><strong>O(V)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Each node and each edge is looked at a constant number of times.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
