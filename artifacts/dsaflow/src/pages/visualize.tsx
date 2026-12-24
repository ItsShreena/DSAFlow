import { useState } from 'react';
import { ArrowRight, ArrowUp, GitBranch, GitMerge, Play, Search, ScanLine, Split, Undo2, X } from 'lucide-react';
import { Link } from 'wouter';
import { visualizers } from '@/data/mock-data';
import { useEscapeKey } from '@/hooks/use-escape-key';

const vizIcons = { scan: ScanLine, search: Search, route: GitBranch, split: Split, 'arrow-up': ArrowUp, undo: Undo2 };

export default function Visualize() {
  const [selected, setSelected] = useState<(typeof visualizers)[number] | null>(null);
  useEscapeKey(() => setSelected(null), selected !== null);
  return <div className="page-content">
    <div className="page-heading"><div><p className="eyebrow">Visual lab</p><h1 className="page-title">See the pattern click.</h1><p className="page-subtitle">Interactive sandboxes for the moments when a diagram says more than a paragraph.</p></div><span className="badge badge-teal">8 sandboxes</span></div>
    <section className="card visualizer-feature" data-testid="card-featured-visualizer"><div className="visualizer-copy"><p className="eyebrow">Featured sandbox</p><h2>Arrays, one clear view.</h2><p>Explore access, search, insertion, deletion, and updates with a step-by-step visual model of how an array changes.</p><Link href="/visualize/array" className="button-primary" data-testid="button-launch-featured"><Play size={14} /> Launch array visualizer</Link></div><div className="visualizer-stage"><div className="array-visual">{[42, 18, 63, 27, 81, 35, 90].map((height, index) => <span key={height} style={{ height: `${height}%` }} data-value={index + 1} />)}</div></div></section>
    <div className="visualizer-grid">
      <Link href="/visualize/binary-tree" className="card viz-card" data-testid="card-visualizer-binary-tree"><GitBranch size={19} /><h3>Binary Tree Visualizer</h3><p>Build a binary search tree and watch each traversal visit one node at a time.</p><span className="button-quiet">Open visualizer <ArrowRight size={13} /></span></Link>
      <Link href="/visualize/recursion" className="card viz-card" data-testid="card-visualizer-recursion"><GitMerge size={19} /><h3>Recursion Visualizer</h3><p>Trace recursive calls, the call stack, and stack unwinding one meaningful step at a time.</p><span className="button-quiet">Open visualizer <ArrowRight size={13} /></span></Link>
      {visualizers.slice(1).map((visualizer) => { const Icon = vizIcons[visualizer.icon as keyof typeof vizIcons]; return <article className="card viz-card" key={visualizer.id} data-testid={`card-visualizer-${visualizer.id}`}><Icon size={19} /><h3>{visualizer.title}</h3><p>{visualizer.description}</p><button className="button-quiet" onClick={() => setSelected(visualizer)} data-testid={`button-launch-${visualizer.id}`}>Open visualizer <ArrowRight size={13} /></button></article>; })}
    </div>
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><div className="modal" onClick={(event) => event.stopPropagation()} data-testid="modal-visualizer-preview"><div className="modal-header"><div><p className="eyebrow">Sandbox preview</p><h2>{selected.title}</h2></div><button className="icon-btn" onClick={() => setSelected(null)} data-testid="button-close-visualizer" aria-label="Close preview"><X size={17} /></button></div><p>{selected.description} This frontend preview is ready for exploration — the full visual state will be part of the next learning pass.</p><div className="divider" style={{ margin: '18px 0' }} /><div style={{ display: 'flex', gap: 8 }}><button className="button-primary" onClick={() => setSelected(null)} data-testid="button-start-visualizer"><Play size={14} /> Start preview</button><button className="button-secondary" onClick={() => setSelected(null)} data-testid="button-dismiss-visualizer">Maybe later</button></div></div></div>}
  </div>;
}