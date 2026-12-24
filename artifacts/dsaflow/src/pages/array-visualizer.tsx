import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Hash, Pencil, Plus, Search, Trash2, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { ArrayStage } from '@/components/visualizer/array-stage';
import { ExplanationPanel } from '@/components/visualizer/explanation-panel';
import { VisualizerControls } from '@/components/visualizer/visualizer-controls';
import type { ArrayFrame, ArrayOperation } from '@/components/visualizer/visualizer-types';

const INITIAL_ARRAY = [2, 5, 7, 11, 14, 18];
const OPERATION_LABELS: Record<Exclude<ArrayOperation, 'idle'>, string> = {
  search: 'Search',
  insert: 'Add element',
  delete: 'Remove element',
  update: 'Update element',
};

const createIdleFrame = (values: number[]): ArrayFrame => ({
  values: [...values],
  activeIndex: null,
  status: 'Ready',
  message: 'Choose an operation to start exploring the array.',
});

function makeSearchFrames(values: number[], target: number): ArrayFrame[] {
  const frames: ArrayFrame[] = [{ ...createIdleFrame(values), message: `Searching for ${target}` }];
  let comparisons = 0;
  for (let index = 0; index < values.length; index += 1) {
    comparisons += 1;
    const found = values[index] === target;
    frames.push({
      values: [...values],
      activeIndex: index,
      status: found ? 'Found' : 'Comparing',
      message: found ? `Found ${target} at index ${index}` : `Compare ${target} with index ${index}`,
      comparisons,
    });
    if (found) break;
  }
  if (frames[frames.length - 1].status !== 'Found') {
    frames.push({ ...frames[frames.length - 1], activeIndex: null, status: 'Not found', message: `${target} is not in this array`, comparisons });
  }
  return frames;
}

function makeInsertFrames(values: number[], value: number, index: number): ArrayFrame[] {
  const safeIndex = Math.max(0, Math.min(index, values.length));
  const withEmptySlot: Array<number | null> = [...values];
  withEmptySlot.splice(safeIndex, 0, null);
  const nextValues = [...values];
  nextValues.splice(safeIndex, 0, value);
  return [
    { ...createIdleFrame(values), message: `Ready to insert ${value} at index ${safeIndex}` },
    { values: withEmptySlot, activeIndex: safeIndex, shiftIndices: Array.from({ length: values.length - safeIndex }, (_, offset) => safeIndex + offset), status: 'Shifting', message: `Shift elements from index ${safeIndex} to the right` },
    { values: withEmptySlot, activeIndex: safeIndex, status: 'Shifting', message: `Make room for ${value} at index ${safeIndex}` },
    { values: nextValues, activeIndex: safeIndex, status: 'Inserted', message: `Inserted ${value} at index ${safeIndex}`, finalValues: nextValues },
  ];
}

function makeDeleteFrames(values: number[], index: number): ArrayFrame[] {
  if (values.length === 1) return [{ values: [...values], activeIndex: 0, status: 'Deleted', message: `Deleted ${values[0]} from the array`, finalValues: [] }];
  const deletedValue = values[index];
  const shiftedValues = values.map((value, position) => position >= index && position < values.length - 1 ? values[position + 1] : position === values.length - 1 ? null : value);
  const nextValues = values.filter((_, position) => position !== index);
  return [
    { ...createIdleFrame(values), activeIndex: index, status: 'Comparing', message: `Highlight ${deletedValue} at index ${index}` },
    { values: [...values], activeIndex: index, shiftIndices: Array.from({ length: values.length - index }, (_, offset) => index + offset), status: 'Deleted', message: `Remove ${deletedValue} and shift later elements left` },
    { values: shiftedValues, activeIndex: Math.min(index, shiftedValues.length - 1), shiftIndices: Array.from({ length: values.length - index - 1 }, (_, offset) => index + offset), status: 'Shifting', message: 'Shift elements left to close the gap' },
    { values: nextValues, activeIndex: Math.min(index, nextValues.length - 1), status: 'Deleted', message: `Deleted ${deletedValue} from index ${index}`, finalValues: nextValues },
  ];
}

function makeUpdateFrames(values: number[], index: number, nextValue: number): ArrayFrame[] {
  const nextValues = values.map((value, position) => position === index ? nextValue : value);
  return [
    { ...createIdleFrame(values), activeIndex: index, status: 'Comparing', message: `Select index ${index} for update` },
    { values: [...values], activeIndex: index, status: 'Shifting', message: `Replace ${values[index]} with ${nextValue}` },
    { values: nextValues, activeIndex: index, status: 'Updated', message: `Updated index ${index} to ${nextValue}`, finalValues: nextValues },
  ];
}

export default function ArrayVisualizer() {
  const [values, setValues] = useState(INITIAL_ARRAY);
  const [operation, setOperation] = useState<ArrayOperation>('search');
  const [frames, setFrames] = useState<ArrayFrame[]>([createIdleFrame(INITIAL_ARRAY)]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [targetValue, setTargetValue] = useState('7');
  const [inputValue, setInputValue] = useState('13');
  const [inputIndex, setInputIndex] = useState('2');
  const [notice, setNotice] = useState('');

  const currentFrame = frames[currentStep] ?? frames[0];
  const canStep = currentStep < frames.length - 1;
  const operationTarget = operation === 'search' ? targetValue : operation === 'insert' ? inputValue : inputIndex;

  const advanceTo = (step: number) => {
    const nextStep = Math.max(0, Math.min(step, frames.length - 1));
    const nextFrame = frames[nextStep];
    setCurrentStep(nextStep);
    if (nextFrame.finalValues) setValues(nextFrame.finalValues);
    if (nextStep === frames.length - 1) setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => advanceTo(currentStep + 1), 780);
    return () => window.clearInterval(timer);
  }, [currentStep, frames, isPlaying]);

  const runOperation = () => {
    setNotice('');
    const parsedValue = inputValue.trim() === '' ? NaN : Number(inputValue);
    const parsedIndex = inputIndex.trim() === '' ? NaN : Number(inputIndex);
    let nextFrames: ArrayFrame[] = [];
    if (operation === 'search') {
      const target = targetValue.trim() === '' ? NaN : Number(targetValue);
      if (!Number.isFinite(target)) { setNotice('Enter a number to search for.'); return; }
      nextFrames = makeSearchFrames(values, target);
    } else if (operation === 'insert') {
      if (!Number.isFinite(parsedValue) || !Number.isInteger(parsedIndex)) { setNotice('Enter a whole-number value and index.'); return; }
      nextFrames = makeInsertFrames(values, parsedValue, parsedIndex);
    } else if (operation === 'delete') {
      if (values.length === 0) { setNotice('The array is empty — add an element first.'); return; }
      if (!Number.isInteger(parsedIndex) || parsedIndex < 0 || parsedIndex >= values.length) { setNotice(`Choose an index from 0 to ${values.length - 1}.`); return; }
      nextFrames = makeDeleteFrames(values, parsedIndex);
    } else if (operation === 'update') {
      if (values.length === 0) { setNotice('The array is empty — add an element first.'); return; }
      if (!Number.isFinite(parsedValue) || !Number.isInteger(parsedIndex) || parsedIndex < 0 || parsedIndex >= values.length) { setNotice(`Choose an index from 0 to ${values.length - 1} and enter a number.`); return; }
      nextFrames = makeUpdateFrames(values, parsedIndex, parsedValue);
    }
    setFrames(nextFrames);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const reset = () => {
    setIsPlaying(false);
    setValues([...INITIAL_ARRAY]);
    setFrames([createIdleFrame(INITIAL_ARRAY)]);
    setCurrentStep(0);
    setNotice('');
  };

  const generateRandom = () => {
    const randomValues = Array.from({ length: 6 }, () => Math.floor(Math.random() * 90) + 1);
    setIsPlaying(false);
    setValues(randomValues);
    setFrames([createIdleFrame(randomValues)]);
    setCurrentStep(0);
    setNotice('Generated a new array. Choose an operation to explore it.');
  };

  const operationIcon = useMemo(() => ({ search: Search, insert: Plus, delete: Trash2, update: Pencil }[operation === 'idle' ? 'search' : operation]), [operation]);

  return (
    <div className="page-content array-visualizer-page">
      <Link href="/visualize" className="visualizer-back-link" data-testid="link-back-to-visualizers"><ArrowLeft size={14} /> Back to visualizers</Link>
      <div className="page-heading array-visualizer-heading"><div><p className="eyebrow">Interactive visualizer</p><h1 className="page-title">Array Visualizer</h1><p className="page-subtitle">See how everyday array operations move through memory, one deliberate step at a time.</p></div><button className="button-secondary" onClick={generateRandom} data-testid="button-generate-random"><Zap size={14} /> Generate random array</button></div>

      <div className="array-visualizer-layout">
        <main className="array-visualizer-main">
          <section className="card array-canvas-card" data-testid="card-array-canvas">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Memory view</p><h2>Watch the array change</h2></div><span className="badge badge-teal">{values.length} elements</span></div>
            <ArrayStage frame={currentFrame} operation={operation} />
            <div className="array-playback-row"><span className="array-step-count">Step {currentStep + 1} of {frames.length}</span><VisualizerControls isPlaying={isPlaying} canStep={canStep} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onNext={() => advanceTo(currentStep + 1)} onReset={reset} /></div>
          </section>

          <section className="card array-operation-card" data-testid="card-array-operation-controls">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Choose an operation</p><h2>Control the array</h2></div><Hash size={17} className="muted" /></div>
            <div className="array-operation-tabs" role="tablist" aria-label="Array operations">
              {(Object.keys(OPERATION_LABELS) as Array<Exclude<ArrayOperation, 'idle'>>).map((item) => {
                const Icon = ({ search: Search, insert: Plus, delete: Trash2, update: Pencil })[item];
                return <button className={`array-operation-tab ${operation === item ? 'active' : ''}`} onClick={() => { setOperation(item); setNotice(''); }} key={item} role="tab" aria-selected={operation === item} data-testid={`button-array-operation-${item}`}><Icon size={14} /> {OPERATION_LABELS[item]}</button>;
              })}
            </div>
            <div className="array-operation-form">
              {operation === 'search' && <label className="visualizer-input-label">Value to search<input className="search-input" type="number" value={targetValue} onChange={(event) => setTargetValue(event.target.value)} data-testid="input-array-search-value" /></label>}
              {operation !== 'search' && <label className="visualizer-input-label">Element value<input className="search-input" type="number" value={inputValue} onChange={(event) => setInputValue(event.target.value)} data-testid="input-array-value" /></label>}
              {operation !== 'search' && <label className="visualizer-input-label">{operation === 'insert' ? 'Insert at index' : 'Index'}<input className="search-input" type="number" min={0} value={inputIndex} onChange={(event) => setInputIndex(event.target.value)} data-testid="input-array-index" /></label>}
              <button className="button-primary array-run-button" onClick={runOperation} data-testid="button-run-array-operation">{operationIcon && (() => { const Icon = operationIcon; return <Icon size={14} />; })()} Run {operation === 'insert' ? 'Insert' : operation === 'delete' ? 'Delete' : operation === 'update' ? 'Update' : 'Search'}</button>
            </div>
            {notice && <p className="visualizer-notice" data-testid="status-array-notice">{notice}</p>}
          </section>
        </main>

        <aside className="array-visualizer-sidebar">
          <ExplanationPanel operation={operation} frames={frames} currentStep={currentStep} target={operationTarget} />
          <section className="card complexity-card" data-testid="card-array-complexity">
            <div className="visualizer-card-heading"><div><p className="eyebrow">Know the tradeoffs</p><h2>Complexity</h2></div></div>
            <div className="complexity-list"><div><span>Access</span><strong>O(1)</strong></div><div><span>Search</span><strong>O(n)</strong></div><div><span>Insert</span><strong>O(n)</strong></div><div><span>Delete</span><strong>O(n)</strong></div></div>
            <p className="complexity-note"><Check size={13} /> Each operation is shown without hiding the work.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}