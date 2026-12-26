import type { LearnTopic } from '@/data/mock-data';
import type { TopicProgress } from '@/lib/progress-selectors';

export const LEARN_FILTERS = ['All topics', 'In progress', 'Not started'] as const;
export type LearnFilter = (typeof LEARN_FILTERS)[number];

/**
 * Filters the Learn page's topic list by search text and by the student's REAL
 * progress (problems actually solved), never by static catalog numbers.
 *  - "In progress": at least one problem solved, but not all of them.
 *  - "Not started": nothing solved yet.
 */
export function filterLearnTopics(
  topics: LearnTopic[],
  progressById: Map<string, TopicProgress>,
  query: string,
  filter: LearnFilter,
): LearnTopic[] {
  const needle = query.trim().toLowerCase();
  return topics.filter((topic) => {
    if (needle && !topic.title.toLowerCase().includes(needle)) return false;
    if (filter === 'All topics') return true;
    const entry = progressById.get(topic.id);
    const solved = entry?.solved ?? 0;
    const total = entry?.total ?? topic.problems;
    return filter === 'In progress' ? solved > 0 && solved < total : solved === 0;
  });
}
