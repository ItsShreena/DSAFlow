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

// A single shared instance is fine: the mock service is stateless per call.
// Swapping in a real judge later means constructing that service here
// instead — nothing below this line needs to know the difference.
const executionService = new MockCodeExecutionService();

export default function ProblemDetail() {
  const [, params] = useRoute('/practice/:problemId');
  const problem = problems.find((item) => item.id === params?.problemId);
  const detail = params?.problemId ? getProblemDetail(params.problemId) : undefined;
  const progress = useRemoteProgress();
  const problemStatus: ProblemStatus = detail ? ((progress.progress.problems[detail.id]?.status as ProblemStatus) ?? 'not-attempted') : 'not-attempted';

  const [code, setCode] = useState(detail?.starterCode ?? '');
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const runToken = useRef(0);

  // Reset editor + results whenever the problem itself changes.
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
          <Link href="/practice" className="button-secondary"><ArrowLeft size={14} /> Back to practice</Link>
        </div>
      </div>
    );
  }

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
          <span className={`badge ${DIFFICULTY_BADGE_CLASS[problem.difficulty]}`} data-testid="badge-problem-difficulty">{problem.difficulty}</span>
          <span className="badge badge-teal" data-testid="badge-problem-topic">{problem.topic}</span>
          <span className={`problem-status-pill ${statusMeta[problemStatus].className}`} data-testid="badge-problem-status">
            <StatusIcon size={12} /> {statusMeta[problemStatus].label}
          </span>
          <span className="problem-detail-acceptance muted"><Clock3 size={13} /> {problem.acceptance} acceptance</span>
        </div>
      </div>

      <div className="problem-detail-layout">
        <ProblemLeftPanel detail={detail} />

        <section className="problem-center-panel card" data-testid="card-problem-editor">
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
        />
      </div>

      {aiContext && <AiAssistantPanel key={detail.id} problem={aiContext} code={code} />}
    </div>
  );
}
