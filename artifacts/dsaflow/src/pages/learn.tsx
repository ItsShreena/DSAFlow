import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Brackets, Grid2X2, Hash, Layers3, Link2, ListOrdered, Network, Repeat2, ScanSearch, Search, Share2, Sparkles, Type, Undo2, Binary, BrainCircuit, GitBranch } from 'lucide-react';
import { Link } from 'wouter';
import { learnTopics } from '@/data/mock-data';

const topicIcons = { brackets: Brackets, type: Type, hash: Hash, pointers: ArrowUpRight, window: ScanSearch, layers: Layers3, list: ListOrdered, link: Link2, tree: Network, binary: Binary, heap: GitBranch, grid: Grid2X2, network: Network, sparkles: Sparkles, undo: Undo2, brain: BrainCircuit, repeat: Repeat2 };

export default function Learn() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All topics');
  const filtered = useMemo(() => learnTopics.filter((topic) => topic.title.toLowerCase().includes(query.toLowerCase()) && (filter === 'All topics' || (filter === 'In progress' ? topic.progress > 0 && topic.progress < 100 : topic.progress === 0))), [query, filter]);
  return <div className="page-content">
    <div className="learn-hero page-heading"><div><p className="eyebrow">Learning path</p><h1 className="page-title">Build the foundations.</h1><p className="page-subtitle">A structured path from first principles to the patterns that show up in real interviews.</p></div><div className="learn-progress-summary"><span>Overall progress</span><strong>42%</strong><div className="progress-track"><div className="progress-fill" style={{ width: '42%' }} /></div></div></div>
    <div className="filter-row learn-filter-row">
      <div className="search-wrap"><Search size={16} /><input className="search-input" placeholder="Search topics" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-search-topics" /></div>
      {['All topics', 'In progress', 'Not started'].map((item) => <button className={`filter-pill ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)} key={item} data-testid={`button-filter-${item.toLowerCase().replace(' ', '-')}`}>{item}</button>)}
    </div>
    {filtered.length ? <div className="learn-topic-grid">{filtered.map((topic) => { const Icon = topicIcons[topic.icon as keyof typeof topicIcons]; return <article className="card learn-topic-card" key={topic.id} data-testid={`card-learn-topic-${topic.id}`}><div className="learn-topic-card-top"><div className="learn-topic-icon"><Icon size={18} /></div><span className={`badge ${topic.difficulty === 'Easy' ? 'badge-teal' : topic.difficulty === 'Medium' ? 'badge-amber' : 'badge-red'}`}>{topic.difficulty}</span></div><h2>{topic.title}</h2><p>{topic.description}</p><div className="learn-topic-meta"><span><strong>{topic.lessons}</strong> lessons</span><span><strong>{topic.problems}</strong> problems</span></div><div className="learn-topic-progress"><div className="learn-topic-progress-label"><span>Progress</span><strong>{topic.progress}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${topic.progress}%` }} /></div></div><Link href={`/learn/${topic.id}`} className="button-primary learn-topic-button" data-testid={`button-start-learning-${topic.id}`}>Start Learning <ArrowRight size={14} /></Link></article>; })}</div> : <div className="card empty-state" data-testid="empty-topics"><Search size={22} /><strong>No topics match that search</strong><p>Try a broader term or clear the filter.</p></div>}
  </div>;
}