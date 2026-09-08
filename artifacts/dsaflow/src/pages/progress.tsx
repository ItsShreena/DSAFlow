import { ArrowRight, CalendarDays, CheckCircle2, Flame, Target, TrendingUp } from 'lucide-react';
import { Link } from 'wouter';
import { mastery } from '@/data/mock-data';

export default function Progress() {
  return <div className="page-content">
    <div className="page-heading"><div><p className="eyebrow">Progress report</p><h1 className="page-title">Momentum you can measure.</h1><p className="page-subtitle">A clear view of what is sticking, what needs another pass, and how far you have moved.</p></div><button className="button-secondary" onClick={() => window.print()} data-testid="button-export-progress"><CalendarDays size={14} /> Export snapshot</button></div>
    <div className="metric-grid">{[
      { id: 'mastery', icon: TrendingUp, label: 'Overall mastery', value: '68%', detail: '+8.4% this month' },
      { id: 'solved', icon: CheckCircle2, label: 'Problems solved', value: '42', detail: '12 this month' },
      { id: 'streak', icon: Flame, label: 'Best streak', value: '14 days', detail: 'Keep going — 7 current' },
    ].map(({ id, icon: Icon, label, value, detail }) => <div className="card metric-card" key={id} data-testid={`card-progress-${id}`}><div className="metric-label"><span>{label}</span><Icon size={15} color="hsl(var(--primary))" /></div><strong data-testid={`text-progress-${id}`}>{value}</strong><small>{detail}</small></div>)}</div>
    <div className="progress-columns">
      <section className="card card-pad" data-testid="card-mastery-by-topic"><div className="section-heading"><div><h2>Mastery by topic</h2><p>Confidence based on recent attempts</p></div><Target size={17} className="muted" /></div><div className="mastery-list">{mastery.map((item) => <div className="mastery-row" key={item.name} data-testid={`row-mastery-${item.name.toLowerCase().replace(' ', '-')}`}><strong>{item.name}</strong><div className="progress-track"><div className={`progress-fill ${item.value < 50 ? 'amber' : ''}`} style={{ width: `${item.value}%` }} /></div><span>{item.value}%</span></div>)}</div></section>
      <section className="card card-pad" data-testid="card-study-history"><div className="section-heading"><div><h2>Study history</h2><p>Minutes focused, last 7 weeks</p></div><span className="badge badge-teal">+18% vs prior</span></div><div className="timeline">{[42, 66, 38, 74, 55, 88, 64, 91, 70, 83, 60, 96, 68, 79].map((height, index) => <div className="timeline-col" key={index}><div className="timeline-bar" style={{ height: `${height}%` }} data-testid={`bar-history-${index}`} /><small>{index % 2 === 0 ? `W${index / 2 + 1}` : ''}</small></div>)}</div><div className="divider" style={{ marginTop: 15 }} /><p className="muted" style={{ fontSize: 11, margin: '13px 0 0' }}>Your most consistent days are Thursday and Saturday.</p></section>
    </div>
    <section className="card card-pad" style={{ marginTop: 18 }} data-testid="card-next-milestone"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}><div><p className="eyebrow">Next milestone</p><h2 style={{ margin: 0, fontSize: 18 }}>Solve 50 problems</h2><p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>8 more deliberate reps will unlock your next marker.</p></div><Link href="/practice" className="button-primary" data-testid="button-progress-practice">Find problems <ArrowRight size={14} /></Link></div><div className="progress-track" style={{ marginTop: 19 }}><div className="progress-fill amber" style={{ width: '84%' }} /></div></section>
  </div>;
}