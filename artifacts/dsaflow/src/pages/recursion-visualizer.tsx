import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, GitMerge, Play as PlayIcon } from 'lucide-react';
import { Link } from 'wouter';
import { RecursionCallStack } from '@/components/visualizer/recursion/recursion-call-stack';
import { RecursionCodePanel } from '@/components/visualizer/recursion/recursion-code-panel';
import { RecursionConceptsPanel } from '@/components/visualizer/recursion/recursion-concepts-panel';
import { RecursionExplanationPanel } from '@/components/visualizer/recursion/recursion-explanation-panel';
import { RecursionTreeCanvas } from '@/components/visualizer/recursion/recursion-tree-canvas';
import { RECURSION_EXAMPLES } from '@/components/visualizer/recursion/recursion-examples';
import type { RecursionExampleId, RecursionStep } from '@/components/visualizer/recursion/recursion-types';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';

const EMPTY_STEP: RecursionStep = {
  id: 'empty',
  kind: 'invoke',
  activeNodeId: '',
  codeLine: 1,
  message: 'Choose an example and press Run trace to begin.',
  explanation: 'Pick one of the examples above, adjust the input if you like, then press Run trace to build the call-by-call walkthrough.',
  tree: [],
  stack: [],
};

export default function RecursionVisualizer() {
  const [exampleId, setExampleId] = useState<RecursionExampleId>('factorial');
  const example = useMemo(() => RECURSION_EXAMPLES.find((item) => item.id === exampleId) ?? RECURSION_EXAMPLES[0], [exampleId]);

  const [inputText, setInputText] = useState(example.defaultInput);
  const [steps, setSteps] = useState<RecursionStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [notice, setNotice] = useState('');

  const hasSteps = steps.length > 0;
  const currentFrame = hasSteps ? steps[currentStep] ?? steps[0] : EMPTY_STEP;
  const canStep = hasSteps && currentStep < steps.length - 1;

  const runTrace = (nextExample = example, rawInput = inputText) => {
    const parsed = nextExample.parseInput(rawInput);
    if (!parsed.ok) {
      setNotice(parsed.error);
      return;
    }
    setNotice('');
    setSteps(nextExample.buildSteps(parsed.value));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const selectExample = (id: RecursionExampleId) => {
    const nextExample = RECURSION_EXAMPLES.find((item) => item.id === id);
    if (!nextExample) return;
    setExampleId(id);
    setInputText(nextExample.defaultInput);
    setIsPlaying(false);
    runTrace(nextExample, nextExample.defaultInput);
  };

  // Build the very first trace once, for the default example.
  useEffect(() => {
    runTrace(example, example.defaultInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const advanceTo = (step: number) => {
    if (!hasSteps) return;
    const nextStep = Math.max(0, Math.min(step, steps.length - 1));
    setCurrentStep(nextStep);
    if (nextStep === steps.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), 1100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, steps, isPlaying]);

  const resetPlayback = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const activeNode = currentFrame.tree.find((node) => node.id === currentFrame.activeNodeId);

  return (
    <div className="page-content recursion-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers">
        <ArrowLeft size={14} /> Back to visualizers
      </Link>
      <div className="page-heading recursion-visualizer-heading">
        <div>
          <p className="eyebrow">Interactive visualizer</p>
          <h1 className="page-title">Recursion Visualizer</h1>
          <p className="page-subtitle">Trace recursive calls one step at a time — watch the call stack grow, the base case fire, and the answer unwind back to the top.</p>
        </div>
      </div>

      <section className="card recursion-builder-card" data-testid="card-recursion-builder">
        <div className="visualizer-card-heading">
          <div>
            <p className="eyebrow">Choose an example</p>
            <h2>Pick a recursive function</h2>
          </div>
          <span className="badge badge-teal">{RECURSION_EXAMPLES.length} examples</span>
        </div>
        <div className="array-operation-tabs recursion-example-tabs" role="tablist" aria-label="Recursion examples">
          {RECURSION_EXAMPLES.map((item) => (
            <button
              key={item.id}
              className={`array-operation-tab ${exampleId === item.id ? 'active' : ''}`}
              onClick={() => selectExample(item.id)}
              role="tab"
              aria-selected={exampleId === item.id}
              data-testid={`button-recursion-example-${item.id}`}
            >
              {item.title}
            </button>
          ))}
        </div>
        <p className="recursion-example-description" data-testid="text-recursion-example-description">{example.description}</p>
        <div className="array-operation-form recursion-input-form">
          <label className="visualizer-input-label">
            {example.inputLabel}
            <input
              className="search-input"
              type={example.inputType === 'number' ? 'number' : 'text'}
              value={inputText}
              onChange={(event) => setInputText(event.target.value)}
              data-testid="input-recursion-value"
            />
          </label>
          <button className="button-primary array-run-button" onClick={() => runTrace()} data-testid="button-run-recursion-trace">
            <PlayIcon size={14} /> Run trace
          </button>
        </div>
        {notice && <p className="visualizer-notice" data-testid="status-recursion-notice">{notice}</p>}
      </section>

      <div className="array-visualizer-layout recursion-visualizer-layout">
        <main className="array-visualizer-main recursion-visualizer-main">
          <section className="card recursion-canvas-card" data-testid="card-recursion-canvas">
            <div className="visualizer-card-heading">
              <div>
                <p className="eyebrow">Execution trace</p>
                <h2>Call stack &amp; recursion tree</h2>
              </div>
              <span className="badge badge-teal">{example.title}</span>
            </div>
            <div className="recursion-canvas-grid">
              <RecursionCallStack tree={currentFrame.tree} stackIds={currentFrame.stack} activeNodeId={currentFrame.activeNodeId} />
              <div className="recursion-tree-wrap">
                <div className="recursion-tree-label"><span>Recursion tree</span><span>{currentFrame.tree.length} call{currentFrame.tree.length === 1 ? '' : 's'} so far</span></div>
                <RecursionTreeCanvas tree={currentFrame.tree} activeNodeId={currentFrame.activeNodeId} />
              </div>
            </div>
            <div className={`array-stage-status recursion-stage-status ${currentFrame.kind}`} data-testid="status-recursion-action">
              <span className="status-dot" />
              <strong>{activeNode ? activeNode.label : 'Ready'}</strong>
              <span>{currentFrame.message}</span>
            </div>
            <div className="array-playback-row">
              <span className="array-step-count" data-testid="text-recursion-step-count">
                {hasSteps ? `Step ${currentStep + 1} of ${steps.length}` : 'No trace yet'}
              </span>
              <VisualizerControls
                isPlaying={isPlaying}
                canStep={canStep}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onNext={() => advanceTo(currentStep + 1)}
                onReset={resetPlayback}
                resetMode="rewind"
              />
            </div>
          </section>

          <section className="card recursion-code-card" data-testid="card-recursion-code-panel">
            <div className="visualizer-card-heading">
              <div>
                <p className="eyebrow">Source</p>
                <h2>{example.title} in Java</h2>
              </div>
              <GitMerge size={17} className="muted" />
            </div>
            <RecursionCodePanel code={example.code} activeLine={currentFrame.codeLine} />
          </section>
        </main>

        <aside className="array-visualizer-sidebar recursion-visualizer-sidebar">
          <RecursionExplanationPanel steps={steps} currentStep={currentStep} activeLabel={activeNode?.label ?? ''} />

          <section className="card complexity-card" data-testid="card-recursion-complexity">
            <div className="visualizer-card-heading">
              <div>
                <p className="eyebrow">Know the tradeoffs</p>
                <h2>Complexity</h2>
              </div>
            </div>
            <div className="complexity-list">
              <div><span>Time</span><strong>{example.complexity.time}</strong></div>
              <div><span>Space</span><strong>{example.complexity.space}</strong></div>
            </div>
            <p className="complexity-note"><Check size={13} /> Space comes from the call stack: one frame per active call.</p>
          </section>

          <RecursionConceptsPanel />
        </aside>
      </div>
    </div>
  );
}
