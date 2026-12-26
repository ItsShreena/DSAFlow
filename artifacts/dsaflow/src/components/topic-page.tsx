
import { useState } from 'react';
import { useRemoteProgress } from '@/hooks/use-remote-progress';
import { computeTopicProgress } from '@/lib/progress-selectors';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  Eye,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { Link } from 'wouter';
import {
  problems,
  type Difficulty,
  type LearnTopic,
  type Lesson,
} from '@/data/mock-data';
import {
  getGetCompletedLessonsQueryKey,
  useGetCompletedLessons,
  useCompleteLesson,
} from '@workspace/api-client-react';

const difficultyClass: Record<Difficulty, string> = {
  Easy: 'badge-teal',
  Medium: 'badge-amber',
  Hard: 'badge-red',
};

type TopicPageProps = {
  topic: LearnTopic;
  lessons: Lesson[];
};

const ARRAY_VISUALIZERS = [
  { id: 'array', label: 'Array', href: '/visualize/array' },
  { id: 'binary-search', label: 'Binary Search', href: '/visualize/binary-search' },
  { id: 'two-pointers', label: 'Two Pointers', href: '/visualize/two-pointers' },
  { id: 'merge-sort', label: 'Merge Sort', href: '/visualize/merge-sort' },
];

export default function TopicPage({ topic, lessons }: TopicPageProps) {
  const [lessonIndex, setLessonIndex] = useState(0);
  const queryClient = useQueryClient();

  // Fetch real database-backed problem progress.
  const { progress } = useRemoteProgress();

  const topicProgress = computeTopicProgress(progress).find(
    (item) => item.id === topic.id,
  );

  const topicTitle = topic.title.toLowerCase();

  const visualizerHref = topicTitle.includes('array')
    ? '/visualize/array'
    : topicTitle.includes('stack')
      ? '/visualize/stack'
      : topicTitle.includes('queue')
        ? '/visualize/queue'
        : topicTitle.includes('tree')
          ? '/visualize/binary-tree'
          : topicTitle.includes('graph')
            ? '/visualize/graph'
            : '/visualize';

  const topicVisualizers =
    topic.id === 'arrays' ? ARRAY_VISUALIZERS : [];

  const completedLessonsQuery = useGetCompletedLessons();
  const completedLessons = completedLessonsQuery.data ?? [];

  const completeLessonMutation = useCompleteLesson({
    mutation: {
      onSuccess: (updatedLessons) => {
        queryClient.setQueryData(
          getGetCompletedLessonsQueryKey(),
          updatedLessons,
        );
      },
    },
  });

  const lesson = lessons[lessonIndex];

  const completedLessonIds = new Set(
    completedLessons
      .filter((item) => item.topicId === topic.id)
      .map((item) => item.lessonId),
  );

  const completedCount = lessons.filter((item) =>
    completedLessonIds.has(item.id),
  ).length;

  const progressPercentage =
    lessons.length > 0
      ? Math.round((completedCount / lessons.length) * 100)
      : 0;

  const isCurrentLessonCompleted =
    !!lesson && completedLessonIds.has(lesson.id);

  const relatedProblems = problems
    .filter((problem) => {
      const title = topic.title.toLowerCase();
      const problemTopic = problem.topic.toLowerCase();

      return (
        problemTopic.includes(title.split(' ')[0]) ||
        title.includes(problemTopic.split(' ')[0])
      );
    })
    .slice(0, 3);

  const visibleProblems = relatedProblems.length
    ? relatedProblems
    : problems.slice(0, 3);

  const handleCompleteLesson = () => {
    if (
      !lesson ||
      isCurrentLessonCompleted ||
      completeLessonMutation.isPending
    ) {
      return;
    }

    completeLessonMutation.mutate({
      data: {
        topicId: topic.id,
        lessonId: lesson.id,
      },
    });
  };

  return (
    <div className="topic-page page-content">
      <Link
        href="/learn"
        className="topic-back-link"
        data-testid="link-back-to-learn"
      >
        <ArrowLeft size={14} /> Back to all topics
      </Link>

      <div className="topic-layout">
        <aside
          className="topic-sidebar card"
          data-testid="topic-lesson-sidebar"
        >
          <div className="topic-sidebar-heading">
            <div className="topic-sidebar-icon">
              <BookOpen size={17} />
            </div>
            <div>
              <p className="eyebrow">Learning path</p>
              <h1>{topic.title}</h1>
            </div>
          </div>

          <div className="topic-sidebar-progress">
            <div className="topic-sidebar-progress-heading">
              <span>Your progress</span>
              <strong>{progressPercentage}%</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            <small>
              {completedCount} of {lessons.length} lessons completed
            </small>
          </div>

          {/* Real solved problem count */}
          <div className="topic-solved-progress">
            <span>Problems solved</span>
            <strong>
              {topicProgress?.solved ?? 0} / {topicProgress?.total ?? topic.problems}
            </strong>
          </div>

          <div className="topic-lesson-list">
            <span className="topic-list-label">Lessons</span>

            {lessons.map((item, index) => {
              const isCompleted = completedLessonIds.has(item.id);

              return (
                <button
                  className={`topic-lesson-button ${
                    index === lessonIndex ? 'active' : ''
                  }`}
                  onClick={() => setLessonIndex(index)}
                  key={item.id}
                  data-testid={`button-topic-lesson-${item.id}`}
                >
                  <span
                    className={`topic-lesson-number ${
                      isCompleted ? 'complete' : ''
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      String(index + 1).padStart(2, '0')
                    )}
                  </span>

                  <span>{item.title}</span>

                  {index === lessonIndex && <ChevronRight size={14} />}
                </button>
              );
            })}
          </div>

          <Link
            href={visualizerHref}
            className="topic-sidebar-visualize"
            data-testid="link-topic-sidebar-visualize"
          >
            <Eye size={14} /> Browse visualizers <ArrowRight size={13} />
          </Link>

          {topicVisualizers.length > 0 && (
            <div data-testid="list-topic-visualizers">
              {topicVisualizers.map((visualizer) => (
                <Link
                  key={visualizer.id}
                  href={visualizer.href}
                  data-testid={`link-topic-visualizer-${visualizer.id}`}
                >
                  {visualizer.label}
                </Link>
              ))}
            </div>
          )}
        </aside>

        <main className="topic-main">
          {lesson && (
            <>
              <div className="topic-main-header">
                <div>
                  <p className="eyebrow">
                    {topic.title} · Lesson {lessonIndex + 1}
                  </p>
                  <h2 data-testid="text-topic-lesson-title">
                    {lesson.title}
                  </h2>
                </div>

                <span
                  className={`badge ${difficultyClass[topic.difficulty]}`}
                >
                  {topic.difficulty} topic
                </span>
              </div>

              <section
                className="card topic-lesson-content"
                data-testid="card-topic-lesson-content"
              >
                <div className="topic-content-block">
                  <div className="topic-content-label">
                    <BookOpen size={15} /> Concept
                  </div>
                  <p className="topic-concept">{lesson.concept}</p>
                </div>

                <div className="topic-content-grid">
                  <div className="topic-content-block">
                    <div className="topic-content-label">
                      <ListChecks size={15} /> Key points
                    </div>

                    <ul className="topic-key-points">
                      {lesson.keyPoints.map((point, index) => (
                        <li
                          key={point}
                          data-testid={`text-topic-key-point-${index}`}
                        >
                          <span>{index + 1}</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="topic-content-block topic-complexity-block">
                    <div className="topic-content-label">
                      <Clock3 size={15} /> Complexity
                    </div>

                    <div className="complexity-pills">
                      <div>
                        <span>Time</span>
                        <strong>{lesson.complexity.time}</strong>
                      </div>
                      <div>
                        <span>Space</span>
                        <strong>{lesson.complexity.space}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="topic-content-block">
                  <div className="topic-content-label">
                    <Code2 size={15} /> Example · {lesson.example.title}
                  </div>

                  <pre className="topic-code-example">
                    <code>
                      {lesson.example.code.replaceAll('\\n', '\n')}
                    </code>
                  </pre>

                  <p className="topic-example-explanation">
                    {lesson.example.explanation}
                  </p>
                </div>

                <div className="topic-content-block">
                  <div className="topic-content-label">
                    <Sparkles size={15} /> Common patterns
                  </div>

                  <div className="pattern-list">
                    {lesson.patterns.map((pattern) => (
                      <span className="pattern-chip" key={pattern}>
                        {pattern}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              <div className="topic-pagination">
                <button
                  className="button-secondary"
                  onClick={() =>
                    setLessonIndex((index) => Math.max(0, index - 1))
                  }
                  disabled={lessonIndex === 0}
                  data-testid="button-topic-previous"
                >
                  <ChevronLeft size={14} /> Previous
                </button>

                <button
                  className="button-primary"
                  onClick={handleCompleteLesson}
                  disabled={
                    isCurrentLessonCompleted ||
                    completeLessonMutation.isPending
                  }
                  data-testid="button-complete-lesson"
                >
                  <CheckCircle2 size={14} />
                  {isCurrentLessonCompleted
                    ? 'Completed'
                    : completeLessonMutation.isPending
                      ? 'Saving...'
                      : 'Mark lesson complete'}
                </button>

                <span>
                  Lesson {lessonIndex + 1} of {lessons.length}
                </span>

                <button
                  className="button-primary"
                  onClick={() =>
                    setLessonIndex((index) =>
                      Math.min(lessons.length - 1, index + 1),
                    )
                  }
                  disabled={lessonIndex === lessons.length - 1}
                  data-testid="button-topic-next"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>

              {completeLessonMutation.isError && (
                <p role="alert">
                  Could not save lesson completion. Please try again.
                </p>
              )}
            </>
          )}

          <section
            className="topic-related-section"
            data-testid="section-topic-related"
          >
            <div className="topic-related-header">
              <div>
                <p className="eyebrow">Put it into practice</p>
                <h2>Keep learning</h2>
              </div>
            </div>

            <div className="topic-related-grid">
              <div className="card topic-related-card">
                <div className="topic-related-card-icon">
                  <ListChecks size={17} />
                </div>
                <h3>Related problems</h3>
                <p>
                  Test your understanding with interview-style problems.
                </p>

                <div className="related-problem-list">
                  {visibleProblems.map((problem) => (
                    <Link
                      href={`/practice/${problem.id}`}
                      key={problem.id}
                      data-testid={`link-related-problem-${problem.id}`}
                    >
                      <span>{problem.title}</span>
                      <span
                        className={`badge ${difficultyClass[problem.difficulty]}`}
                      >
                        {problem.difficulty}
                      </span>
                    </Link>
                  ))}
                </div>

                <Link
                  href="/practice"
                  className="link-inline"
                  data-testid="link-topic-practice"
                >
                  Practice problems <ArrowRight size={13} />
                </Link>
              </div>

              <div className="card topic-related-card topic-action-card">
                <div className="topic-related-card-icon">
                  <Eye size={17} />
                </div>
                <h3>Visualize this concept</h3>
                <p>
                  See the algorithm unfold step by step and build a stronger
                  mental model.
                </p>
                <Link
                  href={visualizerHref}
                  className="button-secondary"
                  data-testid="button-topic-visualize"
                >
                  Browse visualizers <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
