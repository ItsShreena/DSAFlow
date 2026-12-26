
import { Link, useRoute } from 'wouter';
import TopicPage from '@/components/topic-page';
import { getLessonsForTopic, learnTopics } from '@/data/mock-data';

export default function Topic() {
  const [, params] = useRoute('/learn/:topicId');
  const topic = learnTopics.find((item) => item.id === params?.topicId);

  if (!topic) {
    return (
      <div className="page-content">
        <div className="card empty-state" data-testid="empty-topic-page">
          <strong>Topic not found</strong>
          <p>Choose a topic from the learning path to continue.</p>
          <Link href="/learn" className="button-secondary">
            Back to learning path
          </Link>
        </div>
      </div>
    );
  }

  return <TopicPage topic={topic} lessons={getLessonsForTopic(topic.id)} />;
}
