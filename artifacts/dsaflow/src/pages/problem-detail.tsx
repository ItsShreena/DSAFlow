
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Circle, CheckCircle2, Clock3, PenLine } from 'lucide-react';
import { Link, useRoute } from 'wouter';
import { AiAssistantPanel } from '@/components/ai-assistant/ai-assistant-panel';
import type { ProblemAiContext } from '@/components/ai-assistant/ai-assistant-types';
import { CodeEditor } from '@/components/code-editor/code-editor';
import type { ExecutionResult } from '@/components/code-editor/code-editor-types';
import { MockCodeExecutionService } from '@/components/code-editor/mock-execution-service';
import { ProblemLeftPanel } from '@/components/practice/problem-left-panel';
import { ProblemRightPanel } from '@/components/practice/problem-right-panel';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { getProblemDetail } from '@/data/problem-details';
import { problems, DIFFICULTY_BADGE_CLASS } from '@/data/mock-data';
import { ProblemStatus } from '@workspace/api-client-react';

const statusMeta: Record<ProblemStatus, { label: string; className: string; Icon: typeof Circle }> = {
  'not-attempted': { label: 'Not Attempted', className: 'status-not-attempted', Icon: Circle },
  attempted: { label: 'Attempted', className: 'status-attempted', Icon: PenLine },
  solved: { label: 'Solved', className: 'status-solved', Icon: CheckCircle2 },
};

const executionService = new MockCodeExecutionService();

export default function ProblemDetail() {
  const [, params] = useRoute('/practice/:problemId');
  const problem = problems.find((item) => item.id === params?.problemId);
  const detail = params?.problemId ? getProblemDetail(params.problemId) : undefined;
  const progress = useRemoteProgress();
  const problemStatus: ProblemStatus = detail
    ? ((progress.progress.problems[detail.id]?.status as ProblemStatus) ?? 'not-attempted')
    : 'not-attempted';

  const [code, setCode] = useState(detail?.starterCode ?? '');
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const runToken = useRef(0);

  useEffect(() => {
    setCode(detail?.starterCode ?? '');
    setResult(null);
    setIsRunning(false);
    runToken.current += 1;
  }, [detail?.id]);

  const handleRun = async () => {
    if (!detail) return;
    const token = ++runToken.current;
    setIsRunning(true);
    setResult(null);

    try {
      const nextResult = await executionService.run({
        code,
        language: 'java',
        testCases: detail.testCases,
        problemId: detail.id,
      });

      if (token === runToken.current) {
        setResult(nextResult);
        void progress.recordRun(detail.id, nextResult.status === 'accepted');
      }
    } finally {
      if (token === runToken.current) {
        setIsRunning(false);
      }
    }
  };

  const visibleTestCases = useMemo(() => detail?.testCases ?? [], [detail]);
  const StatusIcon = statusMeta[problemStatus].Icon;

  const handleMarkSolved = async () => {
    if (!detail || problemStatus === 'solved') return;
    await progress.recordRun(detail.id, true);
  };

  const aiContext = useMemo<ProblemAiContext | null>(() => {
    if (!problem || !detail) return null;

    return {
      problemId: detail.id,
      title: problem.title,
      difficulty: problem.difficulty,
      topic: problem.topic,
      statement: detail.statement,
      examples: detail.examples,
      constraints: detail.constraints,
      hints: detail.hints,
      approachSummary: detail.approachSummary,
      optimizationTip: detail.optimizationTip,
      expectedComplexity: detail.expectedComplexity,
    };
  }, [problem, detail]);

  if (!problem || !detail) {
    return (
      <div className="page-content">
        <div className="card empty-state" data-testid="empty-problem-detail">
          <strong>Problem not found</strong>
          <p>Choose a problem from the practice arena to continue.</p>
          <Link href="/practice" className="button-secondary">
            <ArrowLeft size={14} /> Back to practice
          </Link>
        </div>
      </div>
    );
  }

  const topic = problem.topic.toLowerCase();

  const visualizer = topic.includes('array')
    ? { href: '/visualize/array', id: 'array', label: 'Array' }
    : topic.includes('stack')
      ? { href: '/visualize/stack', id: 'stack', label: 'Stack' }
      : topic.includes('queue')
        ? { href: '/visualize/queue', id: 'queue', label: 'Queue' }
        : topic.includes('tree')
          ? { href: '/visualize/binary-tree', id: 'binary-tree', label: 'Binary Tree' }
          : topic.includes('graph')
            ? { href: '/visualize/graph', id: 'graph', label: 'Graph' }
            : null;

  return (
    <div className="page-content problem-detail-page">
      <Link href="/practice" className="visualizer-back-link" data-testid="link-back-to-practice">
        <ArrowLeft size={14} /> Back to practice
      </Link>

      <div className="problem-detail-topbar">
        <div>
          <p className="eyebrow">Problem {problem.number}</p>
          <h1 className="page-title" data-testid="text-problem-title">{problem.title}</h1>
        </div>

        <div className="problem-detail-meta">
          <span className={`badge ${DIFFICULTY_BADGE_CLASS[problem.difficulty]}`} data-testid="badge-problem-difficulty">
            {problem.difficulty}
          </span>
          <span className="badge badge-teal" data-testid="badge-problem-topic">{problem.topic}</span>
          <span className={`problem-status-pill ${statusMeta[problemStatus].className}`} data-testid="badge-problem-status">
            <StatusIcon size={12} /> {statusMeta[problemStatus].label}
          </span>
          <span className="problem-detail-acceptance muted">
            <Clock3 size={13} /> {problem.acceptance} acceptance
          </span>
        </div>
      </div>

      {visualizer && (
        <Link
          href={visualizer.href}
          className="button-secondary"
          data-testid={`link-problem-visualizer-${visualizer.id}`}
        >
          Explore {visualizer.label} Visualizer
        </Link>
      )}

      <div className="problem-detail-layout">
        <ProblemLeftPanel detail={detail} />

        <section className="problem-center-panel card" data-testid="card-problem-editor">
          <div className="execution-notice" data-testid="notice-simulated-execution" role="note">
            <strong>Simulated execution</strong>
            <p>
              Code execution uses a simulated service, not a production judge.
              Runs count as attempts.
            </p>
          </div>

          <CodeEditor
            value={code}
            defaultValue={detail.starterCode}
            language="java"
            onChange={setCode}
            onRun={handleRun}
            isRunning={isRunning}
            height="min(640px, 65vh)"
          />
        </section>

        <ProblemRightPanel
          testCases={visibleTestCases}
          result={result}
          isRunning={isRunning}
          expectedComplexity={detail.expectedComplexity}
          onMarkSolved={handleMarkSolved}
          isSolved={problemStatus === 'solved'}
        />
      </div>

      {aiContext && <AiAssistantPanel key={detail.id} problem={aiContext} code={code} />}
    </div>
  );
}
