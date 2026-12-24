import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Flame,
  ListChecks,
  Lock,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'wouter';
import { StatusBanner } from '@/components/status-banner';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { describeAuthError } from '@/lib/auth-context';
import { DIFFICULTY_BADGE_CLASS } from '@/data/mock-data';
import {
  computeAchievements,
  computeActivitySeries,
  computeDashboardStats,
  computeTopicProgress,
  computeWeakAreas,
} from '@/lib/progress-selectors';

export default function Progress() {
  const { progress, isLoading, error, refetch } = useRemoteProgress();
  const stats = computeDashboardStats(progress);
  const topics = computeTopicProgress(progress);
  const weakAreas = computeWeakAreas(progress);
  const activity = computeActivitySeries(progress, 14);
  const achievements = computeAchievements(progress);
  const maxActivity = Math.max(1, ...activity.map((day) => day.attempted));

  const metrics = [
    { id: 'attempted', icon: ListChecks, label: 'Problems attempted', value: String(stats.totalAttempted), detail: `of ${stats.catalogSize} in the catalog` },
    { id: 'solved', icon: CheckCircle2, label: 'Problems solved', value: String(stats.totalSolved), detail: `${stats.overallProgressPercent}% of the catalog` },
    { id: 'easy', icon: Target, label: 'Easy solved', value: String(stats.easySolved), detail: 'Difficulty: Easy' },
    { id: 'medium', icon: Target, label: 'Medium solved', value: String(stats.mediumSolved), detail: 'Difficulty: Medium' },
    { id: 'hard', icon: Target, label: 'Hard solved', value: String(stats.hardSolved), detail: 'Difficulty: Hard' },
    { id: 'streak', icon: Flame, label: 'Current streak', value: `${stats.currentStreak} day${stats.currentStreak === 1 ? '' : 's'}`, detail: `Best: ${stats.bestStreak} day${stats.bestStreak === 1 ? '' : 's'}` },
    { id: 'overall', icon: TrendingUp, label: 'Overall progress', value: `${stats.overallProgressPercent}%`, detail: `${stats.totalSolved}/${stats.catalogSize} catalog problems` },
  ];

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Progress report</p>
          <h1 className="page-title">Momentum you can measure.</h1>
          <p className="page-subtitle">A clear view of what is sticking, what needs another pass, and how far you have moved.</p>
        </div>
        <div className="progress-heading-actions">
          <button className="button-secondary" onClick={() => window.print()} data-testid="button-export-progress">
            <CalendarDays size={14} /> Export snapshot
          </button>
        </div>
      </div>

      {isLoading && <StatusBanner tone="loading" message="Loading your progress…" />}
      {error && <StatusBanner tone="error" message={describeAuthError(error)} onRetry={() => refetch()} />}

      <div className="metric-grid metric-grid-wide">
        {metrics.map(({ id, icon: Icon, label, value, detail }) => (
          <div className="card metric-card" key={id} data-testid={`card-progress-${id}`}>
            <div className="metric-label"><span>{label}</span><Icon size={15} color="hsl(var(--primary))" /></div>
            <strong data-testid={`text-progress-${id}`}>{value}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </div>

      <section className="card card-pad" data-testid="card-topic-progress">
        <div className="section-heading">
          <div><h2>Topic progress</h2><p>Problems solved out of each topic's catalog</p></div>
          <BookOpen size={17} className="muted" />
        </div>
        <div className="topic-progress-grid" data-testid="list-topic-progress">
          {topics.map((topic) => (
            <div className="topic-progress-card" key={topic.id} data-testid={`card-topic-progress-${topic.id}`}>
              <div className="topic-progress-top">
                <strong>{topic.title}</strong>
                <span className={`badge ${DIFFICULTY_BADGE_CLASS[topic.difficulty]}`}>{topic.difficulty}</span>
              </div>
              <div className="progress-track"><div className={`progress-fill ${topic.percent < 40 ? 'amber' : ''}`} style={{ width: `${topic.percent}%` }} /></div>
              <span className="topic-progress-count" data-testid={`text-topic-progress-${topic.id}`}>{topic.solved} / {topic.total} solved</span>
            </div>
          ))}
        </div>
      </section>

      <div className="progress-columns">
        <section className="card card-pad" data-testid="card-activity">
          <div className="section-heading">
            <div><h2>Practice activity</h2><p>Attempts and solves over the last 14 days</p></div>
            <span className="badge badge-teal">{activity.reduce((sum, day) => sum + day.attempted, 0)} attempts</span>
          </div>
          <div className="timeline activity-timeline">
            {activity.map((day) => {
              const attemptedHeight = Math.round((day.attempted / maxActivity) * 100);
              const solvedHeight = day.attempted === 0 ? 0 : Math.round((day.solved / day.attempted) * 100);
              return (
                <div className="timeline-col" key={day.date}>
                  <div className="activity-bar" style={{ height: `${attemptedHeight}%` }} data-testid={`bar-activity-${day.date}`}>
                    {day.solved > 0 && <div className="activity-bar-solved" style={{ height: `${solvedHeight}%` }} />}
                  </div>
                  <small>{day.label}</small>
                </div>
              );
            })}
          </div>
          <div className="divider" style={{ marginTop: 15 }} />
          <p className="muted" style={{ fontSize: 11, margin: '13px 0 0' }}>
            <span className="activity-legend-dot solved" /> Solved &nbsp;&nbsp;<span className="activity-legend-dot" /> Attempted
          </p>
        </section>

        <section className="card card-pad" data-testid="card-weak-areas">
          <div className="section-heading">
            <div><h2>Weak areas</h2><p>Topics that need more practice</p></div>
            <Target size={17} className="muted" />
          </div>
          {weakAreas.length === 0 ? (
            <p className="muted" style={{ fontSize: 12 }} data-testid="text-no-weak-areas">Nothing below 40% right now — solid coverage across topics.</p>
          ) : (
            <div className="dashboard-weak-list" data-testid="list-weak-areas">
              {weakAreas.map((area) => (
                <Link href="/learn" className="dashboard-weak-row" key={area.id} data-testid={`link-weak-area-${area.id}`}>
                  <div className="dashboard-weak-icon"><BookOpen size={14} /></div>
                  <div>
                    <strong>{area.title} — Needs Practice</strong>
                    <span>{area.reason}</span>
                    <div className="progress-track"><div className="progress-fill amber" style={{ width: `${area.percent}%` }} /></div>
                  </div>
                  <ChevronRight size={14} className="muted" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card card-pad" style={{ marginTop: 18 }} data-testid="card-achievements">
        <div className="section-heading">
          <div><h2>Achievements</h2><p>Simple milestones as you build momentum</p></div>
          <Award size={17} className="muted" />
        </div>
        <div className="achievement-grid" data-testid="list-achievements">
          {achievements.map((achievement) => (
            <div className={`achievement-card ${achievement.achieved ? 'unlocked' : ''}`} key={achievement.id} data-testid={`card-achievement-${achievement.id}`}>
              <div className="achievement-icon">{achievement.achieved ? <Award size={16} /> : <Lock size={14} />}</div>
              <strong>{achievement.title}</strong>
              <span>{achievement.description}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
