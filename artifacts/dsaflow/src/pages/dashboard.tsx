import { useMemo } from 'react';
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Code2, Flame, GitBranch, Layers3, Lightbulb, ListChecks, Target, Trophy } from 'lucide-react';
import { Link } from 'wouter';
import { topics, problems, learnTopics, DIFFICULTY_BADGE_CLASS } from '@/data/mock-data';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { computeDashboardStats, computeTopicProgress, computeWeakAreas } from '@/lib/progress-selectors';
import { useAuth, describeAuthError } from '@/lib/auth-context';
import { StatusBanner } from '@/components/status-banner';

const topicIcons = { brackets: Code2, link: GitBranch, layers: Layers3, network: GitBranch, share: GitBranch, grid: Lightbulb };

// The compact dashboard topic cards use their own ids/copy (separate from
// the full 17-topic Learn catalog); this maps each one to its matching
// `learnTopics` id so its progress bar can show real, computed data instead
// of the static numbers that used to live on `topics` in mock-data.ts.
const DASHBOARD_TOPIC_TO_LEARN_TOPIC: Record<string, string> = {
  arrays: 'arrays',
  'linked-lists': 'linked-list',
  'stacks-queues': 'stack',
  trees: 'binary-tree',
  graphs: 'graph',
  'dynamic-programming': 'dynamic-programming',
};

function StatCard({ icon: Icon, value, label, detail, tone }: { icon: typeof CheckCircle2; value: string; label: string; detail: string; tone: string }) {
  return (
    <article className={`card dashboard-stat-card ${tone}`} data-testid={`card-dashboard-stat-${label.toLowerCase().replaceAll(' ', '-')}`}>
      <div className="dashboard-stat-icon"><Icon size={17} /></div>
      <div>
        <strong data-testid={`text-dashboard-stat-${label.toLowerCase().replaceAll(' ', '-')}`}>{value}</strong>
        <span>{label}</span>
      </div>
      <small>{detail}</small>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { progress, isLoading, error, refetch } = useRemoteProgress();
  const stats = computeDashboardStats(progress);
  const topicProgress = computeTopicProgress(progress);
  const weakAreas = computeWeakAreas(progress);

  const solvedLast7Days = useMemo(() => {
    let count = 0;
    for (let daysAgo = 0; daysAgo < 7; daysAgo += 1) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      const key = date.toISOString().slice(0, 10);
      count += progress.activity[key]?.problemsSolved ?? 0;
    }
    return count;
  }, [progress]);

  const masteredTopics = topicProgress.filter((topic) => topic.total > 0 && topic.solved >= topic.total).length;
  const nearMasteryTopics = topicProgress.filter((topic) => topic.percent >= 70 && topic.percent < 100).length;

  // "Continue learning" points at whichever topic is furthest along without
  // being finished — the one closest to a completed mastery.
  const continueTopic = useMemo(() => {
    const inProgress = topicProgress.filter((topic) => topic.percent > 0 && topic.percent < 100).sort((a, b) => b.percent - a.percent);
    const chosen = inProgress[0] ?? topicProgress[0];
    const detail = learnTopics.find((topic) => topic.id === chosen.id);
    return { ...chosen, description: detail?.description ?? '' };
  }, [topicProgress]);

  const recommended = useMemo(() => {
    const statusRank: Record<string, number> = { 'not-attempted': 0, attempted: 1, solved: 2 };
    return [...problems]
      .sort((a, b) => {
        const statusA = progress.problems[a.id]?.status ?? 'not-attempted';
        const statusB = progress.problems[b.id]?.status ?? 'not-attempted';
        return statusRank[statusA] - statusRank[statusB];
      })
      .slice(0, 3);
  }, [progress]);

  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <div className="page-content">
      <header className="dashboard-header" data-testid="header-dashboard">
        <div>
          <p className="eyebrow">Placement preparation</p>
          <h1>Good to see you{firstName ? `, ${firstName}` : ''} <span aria-hidden="true">👋</span></h1>
          <p className="page-subtitle">Continue your DSA journey and strengthen your problem-solving skills.</p>
        </div>
        <Link href="/progress" className="dashboard-streak" data-testid="status-dashboard-streak">
          <div className="dashboard-streak-icon"><Flame size={17} /></div>
          <div><strong>{stats.currentStreak} day{stats.currentStreak === 1 ? '' : 's'}</strong><span>current streak</span></div>
          <ChevronRight size={15} className="muted" />
        </Link>
      </header>

      {isLoading && <StatusBanner tone="loading" message="Loading your dashboard…" />}
      {error && <StatusBanner tone="error" message={describeAuthError(error)} onRetry={() => refetch()} />}

      <section className="dashboard-stat-grid" aria-label="Your statistics">
        <StatCard icon={CheckCircle2} value={String(stats.totalSolved)} label="Problems Solved" detail={`+${solvedLast7Days} this week`} tone="teal" />
        <StatCard icon={Flame} value={`${stats.currentStreak} day${stats.currentStreak === 1 ? '' : 's'}`} label="Current Streak" detail={`Personal best: ${stats.bestStreak} day${stats.bestStreak === 1 ? '' : 's'}`} tone="amber" />
        <StatCard icon={BookOpen} value={`${masteredTopics} / ${topicProgress.length}`} label="Topics Mastered" detail={`${nearMasteryTopics} topics close to mastery`} tone="blue" />
        <StatCard icon={ListChecks} value={String(stats.totalAttempted)} label="Problems Attempted" detail={`${stats.overallProgressPercent}% catalog solved`} tone="red" />
      </section>

      <div className="dashboard-main-grid">
        <div className="dashboard-primary-column">
          <section className="card dashboard-continue-card" data-testid="card-dashboard-continue-learning">
            <div className="dashboard-continue-copy">
              <div className="dashboard-section-kicker"><span className="badge badge-teal">IN PROGRESS</span><span>Next up in your learning path</span></div>
              <p className="eyebrow">Current topic</p>
              <h2>{continueTopic.title}</h2>
              <p className="dashboard-continue-description">{continueTopic.description}</p>
              <div className="dashboard-continue-meta">
                <span><CheckCircle2 size={14} /> {continueTopic.solved} of {continueTopic.total} problems solved</span>
                <strong>{continueTopic.percent}%</strong>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${continueTopic.percent}%` }} /></div>
              <Link href={`/learn/${continueTopic.id}`} className="button-primary" data-testid="button-dashboard-continue-learning">Continue Learning <ArrowRight size={14} /></Link>
            </div>
            <div className="dashboard-continue-art" aria-hidden="true">
              <div className="dashboard-code-line"><span className="code-keyword">while</span> (left &lt; right) {'{'}</div>
              <div className="dashboard-code-line code-indent"><span className="code-keyword">if</span> (sum &gt; target) left++;</div>
              <div className="dashboard-code-line">{'}'}</div>
              <div className="dashboard-continue-ring"><span>{continueTopic.percent}<small>%</small></span></div>
            </div>
          </section>

          <section className="dashboard-section" data-testid="section-dashboard-topics">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Keep building</p><h2>DSA Topics</h2></div><Link href="/learn" className="link-inline" data-testid="link-dashboard-all-topics">View all topics <ArrowRight size={13} /></Link></div>
            <div className="dashboard-topic-grid">
              {topics.map((topic) => {
                const Icon = topicIcons[topic.icon as keyof typeof topicIcons];
                const learnTopicId = DASHBOARD_TOPIC_TO_LEARN_TOPIC[topic.id];
                const real = topicProgress.find((item) => item.id === learnTopicId);
                const percent = real?.percent ?? topic.progress;
                const solved = real?.solved ?? topic.problemsSolved;
                return <article className="card dashboard-topic-card" key={topic.id} data-testid={`card-dashboard-topic-${topic.id}`}>
                  <div className="dashboard-topic-top"><div className="dashboard-topic-icon"><Icon size={17} /></div><span className={`badge ${DIFFICULTY_BADGE_CLASS[topic.difficulty]}`}>{topic.difficulty}</span></div>
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                  <div className="dashboard-topic-progress"><div className="dashboard-topic-progress-label"><span>{percent}% complete</span><span>{solved} solved</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${percent}%` }} /></div></div>
                  <Link href={learnTopicId ? `/learn/${learnTopicId}` : '/learn'} className="dashboard-topic-link" data-testid={`link-dashboard-topic-${topic.id}`}>Continue <ArrowRight size={13} /></Link>
                </article>;
              })}
            </div>
          </section>
        </div>

        <aside className="dashboard-secondary-column">
          <section className="card dashboard-side-card" data-testid="card-dashboard-recommended">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Suggested for you</p><h2>Recommended Problems</h2></div><Target size={16} className="muted" /></div>
            <div className="dashboard-problem-list">
              {recommended.map((problem) => { const solved = progress.problems[problem.id]?.status === 'solved'; return <Link href={`/practice/${problem.id}`} className="dashboard-problem-row" key={problem.id} data-testid={`link-dashboard-problem-${problem.id}`}>
                <div className={`dashboard-problem-status ${solved ? 'solved' : ''}`}>{solved && <Check size={11} />}</div>
                <div className="dashboard-problem-copy"><strong>{problem.title}</strong><span>{problem.topic} <i /> {problem.time}</span></div>
                <span className={`badge ${DIFFICULTY_BADGE_CLASS[problem.difficulty]}`}>{problem.difficulty}</span>
              </Link>; })}
            </div>
            <Link href="/practice" className="button-secondary dashboard-full-button" data-testid="button-dashboard-practice">Explore practice <ArrowRight size={14} /></Link>
          </section>

          <section className="card dashboard-side-card dashboard-weak-card" data-testid="card-dashboard-weak-areas">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Focus next</p><h2>Weak Areas</h2></div><Trophy size={16} className="muted" /></div>
            <p className="dashboard-side-intro">A little focused practice here will make the biggest difference.</p>
            {weakAreas.length === 0 ? (
              <p className="muted" style={{ fontSize: 12 }} data-testid="text-no-dashboard-weak-areas">Nothing below 40% right now — solid coverage across topics.</p>
            ) : (
              <div className="dashboard-weak-list">
                {weakAreas.map((area) => <Link href={`/learn/${area.id}`} className="dashboard-weak-row" key={area.id} data-testid={`link-dashboard-weak-area-${area.id}`}>
                  <div className="dashboard-weak-icon"><BookOpen size={14} /></div>
                  <div><strong>{area.title}</strong><span>{area.reason}</span><div className="progress-track"><div className="progress-fill amber" style={{ width: `${area.percent}%` }} /></div></div>
                  <ChevronRight size={14} className="muted" />
                </Link>)}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
