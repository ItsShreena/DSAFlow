import { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Clock3, Flame, Target, Trophy, Zap } from 'lucide-react';
import { Link } from 'wouter';
import { weekActivity } from '@/data/mock-data';

const plan = [
  { id: 'arrays', title: 'Complete Arrays & Strings lesson 6', meta: 'Learning path · 12 min', time: '12 min', done: true },
  { id: 'stock', title: 'Solve Best Time to Buy and Sell Stock', meta: 'Practice · Easy', time: '20 min', done: false },
  { id: 'review', title: 'Review your weak topics', meta: 'Progress check-in', time: '8 min', done: false },
];

export default function Dashboard() {
  const [completed, setCompleted] = useState(plan.filter((item) => item.done).map((item) => item.id));
  const togglePlan = (id: string) => setCompleted((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  return (
    <div className="page-content">
      <div className="welcome-banner" data-testid="card-dashboard-welcome">
        <div><p className="eyebrow" style={{ color: 'hsl(var(--sidebar-primary))' }}>Tuesday, 14 May 2025</p><h1>Make one good move today, Arjun.</h1><p>Small, consistent reps compound into interview confidence.</p></div>
        <div className="streak-chip" data-testid="status-current-streak"><Flame size={18} color="hsl(var(--accent))" /><div><strong>7 days</strong><span>current streak</span></div></div>
      </div>
      <div className="stat-grid">
        {[
          { id: 'problems', icon: CheckCircle2, value: '42', label: 'problems solved' },
          { id: 'streak', icon: Flame, value: '7 days', label: 'practice streak' },
          { id: 'study', icon: Clock3, value: '6.4h', label: 'study this week' },
          { id: 'mastery', icon: Trophy, value: '68%', label: 'overall mastery' },
        ].map(({ id, icon: Icon, value, label }) => <div className="card stat-card" key={id} data-testid={`card-stat-${id}`}><Icon size={17} className="stat-icon" /><strong data-testid={`text-stat-${id}`}>{value}</strong><span>{label}</span></div>)}
      </div>
      <div className="dashboard-grid">
        <div>
          <section className="card card-pad continue-card" data-testid="card-continue-learning">
            <div><div className="continue-meta"><span className="badge badge-teal">IN PROGRESS</span><span className="muted" style={{ fontSize: 11 }}>Lesson 6 of 18</span></div><h2>Sliding window patterns</h2><p>Arrays & Strings <span style={{ margin: '0 5px', opacity: .5 }}>·</span> 12 minutes remaining</p><Link href="/learn" className="button-primary" data-testid="button-continue-learning">Continue learning <ArrowRight size={14} /></Link></div>
            <div className="continue-visual" aria-label="64 percent complete"><div className="ring"><span>64%</span></div></div>
          </section>
          <section className="card card-pad activity-card" data-testid="card-weekly-activity">
            <div className="section-heading"><div><h2>Weekly activity</h2><p>Your last 7 study sessions</p></div><span className="badge badge-amber"><Zap size={11} style={{ marginRight: 4 }} /> 6.4 hrs</span></div>
            <div className="activity-bars">{weekActivity.map((item, index) => <div className="activity-column" key={`${item.day}-${index}`}><div className={`activity-bar ${index === 6 ? 'today' : ''}`} style={{ height: `${item.minutes * 1.25}px` }} data-testid={`bar-activity-${index}`} /><span className="activity-day">{item.day}</span></div>)}</div>
          </section>
        </div>
        <div>
          <section className="card card-pad" data-testid="card-todays-plan">
            <div className="section-heading"><div><h2>Today's plan</h2><p>2 of 3 complete</p></div><Target size={17} className="muted" /></div>
            <div className="plan-list">{plan.map((item) => { const done = completed.includes(item.id); return <div className="plan-row" key={item.id}><button className={`plan-check ${done ? 'done' : ''}`} onClick={() => togglePlan(item.id)} data-testid={`button-plan-${item.id}`} aria-label={`${done ? 'Mark incomplete' : 'Mark complete'} ${item.title}`}>{done && <Check size={13} />}</button><div><strong>{item.title}</strong><small>{item.meta}</small></div><span className="plan-time">{item.time}</span></div>; })}</div>
          </section>
          <section className="card card-pad" style={{ marginTop: 18 }} data-testid="card-recent-activity">
            <div className="section-heading"><h2>Recent activity</h2><Link href="/progress" className="link-inline" data-testid="link-view-progress">View progress <ArrowRight size={13} /></Link></div>
            <div className="activity-feed">
              <div className="feed-item"><div className="feed-dot" /><div><strong>Solved Two Sum</strong><small>Arrays · 18 minutes · Today</small></div></div>
              <div className="feed-item"><div className="feed-dot" /><div><strong>Finished lesson: Hash maps</strong><small>Arrays & Strings · Yesterday</small></div></div>
              <div className="feed-item"><div className="feed-dot" /><div><strong>Reached a 7 day streak</strong><small>Milestone · 2 days ago</small></div></div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}