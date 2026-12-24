import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Filter, PenLine, Search } from 'lucide-react';
import { Link } from 'wouter';
import { StatusBanner } from '@/components/status-banner';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { describeAuthError } from '@/lib/auth-context';
import { problems, DIFFICULTY_BADGE_CLASS } from '@/data/mock-data';
import { ProblemStatus } from '@workspace/api-client-react';

const statusMeta: Record<ProblemStatus, { label: string; className: string; Icon: typeof Circle }> = {
  'not-attempted': { label: 'Solve', className: 'not-attempted', Icon: Circle },
  attempted: { label: 'Continue', className: 'attempted', Icon: PenLine },
  solved: { label: 'Solved', className: 'solved', Icon: CheckCircle2 },
};

export default function Practice() {
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('All levels');
  const { progress, isLoading, error, refetch } = useRemoteProgress();
  const statusFor = (id: string): ProblemStatus => (progress.problems[id]?.status as ProblemStatus) ?? 'not-attempted';
  const solvedCount = useMemo(() => problems.filter((problem) => statusFor(problem.id) === 'solved').length, [progress]);
  const filtered = useMemo(() => problems.filter((problem) => problem.title.toLowerCase().includes(query.toLowerCase()) && (difficulty === 'All levels' || problem.difficulty === difficulty)), [query, difficulty]);
  return <div className="page-content">
    <div className="page-heading"><div><p className="eyebrow">Practice arena</p><h1 className="page-title">Choose your next rep.</h1><p className="page-subtitle">Focused problem sets with just enough context to keep you moving.</p></div><div className="badge badge-amber" data-testid="status-practice-count">{isLoading ? '…' : `${solvedCount} / ${problems.length} solved`}</div></div>
    {error && <StatusBanner tone="error" message={describeAuthError(error)} onRetry={() => refetch()} />}
    <div className="filter-row"><div className="search-wrap"><Search size={16} /><input className="search-input" type="search" placeholder="Search problems" aria-label="Search problems" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-search-problems" /></div><select className="select-input" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Filter by difficulty" data-testid="select-difficulty"><option>All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select><button className="button-secondary" onClick={() => { setQuery(''); setDifficulty('All levels'); }} data-testid="button-clear-filters"><Filter size={14} /> Clear</button></div>
    <div className="card practice-list" data-testid="list-practice-problems"><div className="practice-header"><span>Problem</span><span>Topic</span><span>Difficulty</span><span>Acceptance</span><span /></div>{filtered.length ? filtered.map((problem) => { const status = statusFor(problem.id); const meta = statusMeta[status]; return <div className="problem-row" key={problem.id} data-testid={`row-problem-${problem.id}`}><Link href={`/practice/${problem.id}`} className="problem-name" data-testid={`link-problem-${problem.id}`}><span className="problem-number">{problem.number}</span><strong>{problem.title}</strong></Link><span className="muted">{problem.topic}</span><span className={`badge ${DIFFICULTY_BADGE_CLASS[problem.difficulty]}`}>{problem.difficulty}</span><span className="muted">{problem.acceptance}</span><div className="problem-action"><Link href={`/practice/${problem.id}`} className={`solve-button ${meta.className}`} data-testid={`button-solve-${problem.id}`}><meta.Icon size={12} /> {meta.label}</Link></div></div>; }) : <div className="empty-state" data-testid="empty-problems"><Search size={22} /><strong>No problems found</strong><p>Adjust your search or choose another difficulty.</p></div>}</div>
  </div>;
}
