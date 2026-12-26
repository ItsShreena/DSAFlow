
import { ArrowRight, GitBranch, Play } from 'lucide-react';
import { Link } from 'wouter';
import { ALL_VISUALIZERS } from '@/data/topic-visualizers';

const DATA_STRUCTURE_IDS = new Set([
  'array',
  'stack',
  'queue',
  'linked-list',
  'binary-tree',
  'heap',
  'trie',
  'graph',
]);

const descriptions: Record<string, string> = {
  array: 'Explore array access, searching, insertion, deletion and updates.',
  'binary-search': 'Watch binary search narrow down a sorted search space.',
  'two-pointers': 'Understand how two pointers move through an array.',
  'merge-sort': 'Visualize divide, conquer and merge operations.',
  stack: 'Explore push, pop and last-in-first-out operations.',
  queue: 'Understand enqueue, dequeue and first-in-first-out operations.',
  'linked-list': 'Follow nodes, links, insertion and deletion.',
  'binary-tree': 'Build a binary search tree and explore its traversals.',
  heap: 'Explore heap structure and priority-based operations.',
  trie: 'Visualize prefix trees, insertion and word searching.',
  graph: 'Explore graph traversal using BFS and DFS.',
  recursion: 'Trace recursive calls and stack unwinding.',
  backtracking: 'Follow choices, constraints and backtracking steps.',
};

export default function Visualize() {
  const dataStructures = ALL_VISUALIZERS.filter((item) =>
    DATA_STRUCTURE_IDS.has(item.id),
  );

  const algorithms = ALL_VISUALIZERS.filter(
    (item) => !DATA_STRUCTURE_IDS.has(item.id),
  );

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Visual lab</p>
          <h1 className="page-title">See the pattern click.</h1>
          <p className="page-subtitle">
            Interactive sandboxes for understanding data structures and algorithms.
          </p>
        </div>
        <span className="badge badge-teal">
          {ALL_VISUALIZERS.length} visualizers
        </span>
      </div>

      <section
        className="card visualizer-feature"
        data-testid="card-featured-visualizer"
      >
        <div className="visualizer-copy">
          <p className="eyebrow">Featured sandbox</p>
          <h2>Arrays, one clear view.</h2>
          <p>
            Explore access, search, insertion, deletion and updates with
            a step-by-step visual model.
          </p>
          <Link
            href="/visualize/array"
            className="button-primary"
            data-testid="button-launch-featured"
          >
            <Play size={14} /> Launch array visualizer
          </Link>
        </div>

        <div className="visualizer-stage">
          <div className="array-visual">
            {[42, 18, 63, 27, 81, 35, 90].map((height, index) => (
              <span
                key={height}
                style={{ height: `${height}%` }}
                data-value={index + 1}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="visualizer-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore</p>
            <h2>Data Structures</h2>
          </div>
          <span className="muted">{dataStructures.length} visualizers</span>
        </div>

        <div className="visualizer-grid">
          {dataStructures.map((item) => (
            <Link
              key={item.id}
              href={item.route}
              className="card viz-card"
              data-testid={`card-visualizer-${item.id}`}
            >
              <GitBranch size={19} />
              <h3>{item.title}</h3>
              <p>{descriptions[item.id]}</p>
              <span className="button-quiet">
                Open visualizer <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="visualizer-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore</p>
            <h2>Algorithms &amp; Patterns</h2>
          </div>
          <span className="muted">{algorithms.length} visualizers</span>
        </div>

        <div className="visualizer-grid">
          {algorithms.map((item) => (
            <Link
              key={item.id}
              href={item.route}
              className="card viz-card"
              data-testid={`card-visualizer-${item.id}`}
            >
              <GitBranch size={19} />
              <h3>{item.title}</h3>
              <p>{descriptions[item.id]}</p>
              <span className="button-quiet">
                Open visualizer <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
