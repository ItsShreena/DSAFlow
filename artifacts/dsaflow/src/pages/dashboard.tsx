import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Clock3, Code2, Flame, GitBranch, Layers3, Lightbulb, Target, Trophy } from 'lucide-react';
import { Link } from 'wouter';
import { topics, recommendedProblems, weakAreas, type Difficulty } from '@/data/mock-data';

const topicIcons = { brackets: Code2, link: GitBranch, layers: Layers3, network: GitBranch, share: GitBranch, grid: Lightbulb };

const difficultyClass: Record<Difficulty, string> = {
  Easy: 'badge-teal',
  Medium: 'badge-amber',
  Hard: 'badge-red',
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
  return (
    <div className="page-content">
      <header className="dashboard-header" data-testid="header-dashboard">
        <div>
          <p className="eyebrow">Placement preparation</p>
          <h1>Good evening <span aria-hidden="true">👋</span></h1>
          <p className="page-subtitle">Continue your DSA journey and strengthen your problem-solving skills.</p>
        </div>
        <div className="dashboard-streak" data-testid="status-dashboard-streak">
          <div className="dashboard-streak-icon"><Flame size={17} /></div>
          <div><strong>7 days</strong><span>current streak</span></div>
          <ChevronRight size={15} className="muted" />
        </div>
      </header>

      <section className="dashboard-stat-grid" aria-label="Your statistics">
        <StatCard icon={CheckCircle2} value="42" label="Problems Solved" detail="+6 this week" tone="teal" />
        <StatCard icon={Flame} value="7 days" label="Current Streak" detail="Personal best: 12 days" tone="amber" />
        <StatCard icon={BookOpen} value="4 / 16" label="Topics Mastered" detail="2 topics close to mastery" tone="blue" />
        <StatCard icon={Clock3} value="6.4h" label="Practice Hours" detail="+1.8h from last week" tone="red" />
      </section>

      <div className="dashboard-main-grid">
        <div className="dashboard-primary-column">
          <section className="card dashboard-continue-card" data-testid="card-dashboard-continue-learning">
            <div className="dashboard-continue-copy">
              <div className="dashboard-section-kicker"><span className="badge badge-teal">IN PROGRESS</span><span>Next up in your learning path</span></div>
              <p className="eyebrow">Current topic</p>
              <h2>Sliding Window Patterns</h2>
              <p className="dashboard-continue-description">Learn how to maintain a dynamic range and solve array problems in one pass.</p>
              <div className="dashboard-continue-meta">
                <span><CheckCircle2 size={14} /> 6 of 9 lessons completed</span>
                <strong>64%</strong>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: '64%' }} /></div>
              <Link href="/learn" className="button-primary" data-testid="button-dashboard-continue-learning">Continue Learning <ArrowRight size={14} /></Link>
            </div>
            <div className="dashboard-continue-art" aria-hidden="true">
              <div className="dashboard-code-line"><span className="code-keyword">while</span> (left &lt; right) {'{'}</div>
              <div className="dashboard-code-line code-indent"><span className="code-keyword">if</span> (sum &gt; target) left++;</div>
              <div className="dashboard-code-line">{'}'}</div>
              <div className="dashboard-continue-ring"><span>64<small>%</small></span></div>
            </div>
          </section>

          <section className="dashboard-section" data-testid="section-dashboard-topics">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Keep building</p><h2>DSA Topics</h2></div><Link href="/learn" className="link-inline" data-testid="link-dashboard-all-topics">View all topics <ArrowRight size={13} /></Link></div>
            <div className="dashboard-topic-grid">
              {topics.map((topic) => {
                const Icon = topicIcons[topic.icon as keyof typeof topicIcons];
                return <article className="card dashboard-topic-card" key={topic.id} data-testid={`card-dashboard-topic-${topic.id}`}>
                  <div className="dashboard-topic-top"><div className="dashboard-topic-icon"><Icon size={17} /></div><span className={`badge ${difficultyClass[topic.difficulty]}`}>{topic.difficulty}</span></div>
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                  <div className="dashboard-topic-progress"><div className="dashboard-topic-progress-label"><span>{topic.progress}% complete</span><span>{topic.problemsSolved} solved</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${topic.progress}%` }} /></div></div>
                  <Link href="/learn" className="dashboard-topic-link" data-testid={`link-dashboard-topic-${topic.id}`}>Continue <ArrowRight size={13} /></Link>
                </article>;
              })}
            </div>
          </section>
        </div>

        <aside className="dashboard-secondary-column">
          <section className="card dashboard-side-card" data-testid="card-dashboard-recommended">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Suggested for you</p><h2>Recommended Problems</h2></div><Target size={16} className="muted" /></div>
            <div className="dashboard-problem-list">
              {recommendedProblems.map((problem) => <Link href="/practice" className="dashboard-problem-row" key={problem.id} data-testid={`link-dashboard-problem-${problem.id}`}>
                <div className={`dashboard-problem-status ${problem.solved ? 'solved' : ''}`}>{problem.solved && <Check size={11} />}</div>
                <div className="dashboard-problem-copy"><strong>{problem.title}</strong><span>{problem.topic} <i /> {problem.estimatedTime}</span></div>
                <span className={`badge ${difficultyClass[problem.difficulty]}`}>{problem.difficulty}</span>
              </Link>)}
            </div>
            <Link href="/practice" className="button-secondary dashboard-full-button" data-testid="button-dashboard-practice">Explore practice <ArrowRight size={14} /></Link>
          </section>

          <section className="card dashboard-side-card dashboard-weak-card" data-testid="card-dashboard-weak-areas">
            <div className="dashboard-section-heading"><div><p className="eyebrow">Focus next</p><h2>Weak Areas</h2></div><Trophy size={16} className="muted" /></div>
            <p className="dashboard-side-intro">A little focused practice here will make the biggest difference.</p>
            <div className="dashboard-weak-list">
              {weakAreas.map((area) => <Link href="/learn" className="dashboard-weak-row" key={area.id} data-testid={`link-dashboard-weak-area-${area.id}`}>
                <div className="dashboard-weak-icon"><BookOpen size={14} /></div>
                <div><strong>{area.title}</strong><span>{area.reason}</span><div className="progress-track"><div className="progress-fill amber" style={{ width: `${area.progress}%` }} /></div></div>
                <ChevronRight size={14} className="muted" />
              </Link>)}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}