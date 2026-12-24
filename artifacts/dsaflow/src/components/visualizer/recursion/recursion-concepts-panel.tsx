import { BookOpen } from 'lucide-react';
import { RECURSION_CONCEPTS } from './recursion-examples';

export function RecursionConceptsPanel() {
  return (
    <section className="card recursion-concepts-card" data-testid="card-recursion-concepts">
      <div className="visualizer-card-heading">
        <div>
          <p className="eyebrow">Beginner primer</p>
          <h2>Recursion concepts</h2>
        </div>
        <BookOpen size={17} className="muted" />
      </div>
      <dl className="recursion-concepts-list">
        {RECURSION_CONCEPTS.map((concept) => (
          <div className="recursion-concept-item" key={concept.term} data-testid={`text-recursion-concept-${concept.term.toLowerCase().replace(/\s+/g, '-')}`}>
            <dt>{concept.term}</dt>
            <dd>{concept.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
