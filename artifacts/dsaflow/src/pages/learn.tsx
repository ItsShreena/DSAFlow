import { useMemo, useState } from 'react';
import { ArrowRight, Brackets, Grid2X2, Layers3, Link2, Network, Search, Share2 } from 'lucide-react';
import { topics } from '@/data/mock-data';

const topicIcons = { brackets: Brackets, link: Link2, layers: Layers3, network: Network, share: Share2, grid: Grid2X2 };

export default function Learn() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All topics');
  const [notice, setNotice] = useState('');
  const filtered = useMemo(() => topics.filter((topic) => topic.title.toLowerCase().includes(query.toLowerCase()) && (filter === 'All topics' || (filter === 'In progress' ? topic.progress > 0 && topic.progress < 100 : topic.progress === 0))), [query, filter]);
  return <div className="page-content">
    <div className="page-heading"><div><p className="eyebrow">Learning path</p><h1 className="page-title">Build the foundations.</h1><p className="page-subtitle">A structured path from first principles to the patterns that show up in real interviews.</p></div><span className="badge badge-teal" data-testid="status-learning-progress">42% path complete</span></div>
    <div className="filter-row">
      <div className="search-wrap"><Search size={16} /><input className="search-input" placeholder="Search topics" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-search-topics" /></div>
      {['All topics', 'In progress', 'Not started'].map((item) => <button className={`filter-pill ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)} key={item} data-testid={`button-filter-${item.toLowerCase().replace(' ', '-')}`}>{item}</button>)}
    </div>
    {notice && <div className="card" style={{ padding: '11px 14px', marginBottom: 16, color: 'hsl(var(--primary))', fontSize: 12 }} data-testid="status-topic-notice">{notice}</div>}
    {filtered.length ? <div className="catalog-grid">{filtered.map((topic) => { const Icon = topicIcons[topic.icon as keyof typeof topicIcons]; return <article className="card topic-card" key={topic.id} data-testid={`card-topic-${topic.id}`}><div className="topic-icon"><Icon size={18} /></div><h3>{topic.title}</h3><p>{topic.description}</p><div className="topic-bottom"><div className="topic-progress-label"><span>{topic.progress}% complete</span><span>{topic.lessons} lessons</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${topic.progress}%` }} /></div><button className="button-quiet" onClick={() => setNotice(`${topic.title} is queued as your next learning focus.`)} data-testid={`button-open-topic-${topic.id}`}>Open topic <ArrowRight size={13} /></button></div></article>; })}</div> : <div className="card empty-state" data-testid="empty-topics"><Search size={22} /><strong>No topics match that search</strong><p>Try a broader term or clear the filter.</p></div>}
  </div>;
}