import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { learnTopics, problems } from '@/data/mock-data';
import { LEARN_TOPIC_VISUALIZERS, PROBLEM_TOPIC_VISUALIZERS, getVisualizersForLearnTopic, getVisualizersForProblemTopic } from '@/data/topic-visualizers';

const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const vizSource = readFileSync(resolve(process.cwd(), 'src/data/topic-visualizers.ts'), 'utf8');
const routed = new Set([...appSource.matchAll(/path="(\/visualize\/[a-z-]+)"/g)].map((m) => m[1]));
const registered = new Set([...vizSource.matchAll(/route: '(\/visualize\/[a-z-]+)'/g)].map((m) => m[1]));

test('every visualizer link on Learn/Practice points at a route that exists in App.tsx', () => {
  const links = [...Object.values(LEARN_TOPIC_VISUALIZERS), ...Object.values(PROBLEM_TOPIC_VISUALIZERS)].flat();
  assert.ok(links.length > 0);
  for (const link of links) assert.ok(routed.has(link.route), `${link.route} is not routed`);
});

test('the Visualize landing page registry and the router agree exactly', () => {
  assert.deepEqual([...registered].sort(), [...routed].sort());
});

test('every key in the topic maps is a real Learn topic id / Practice topic label', () => {
  const ids = new Set(learnTopics.map((topic) => topic.id));
  for (const id of Object.keys(LEARN_TOPIC_VISUALIZERS)) assert.ok(ids.has(id), `unknown learn topic "${id}"`);
  const labels = new Set(problems.map((problem) => problem.topic));
  for (const label of Object.keys(PROBLEM_TOPIC_VISUALIZERS)) assert.ok(labels.has(label), `unknown problem topic "${label}"`);
});

test('lookups return [] (not undefined) for topics without a visualizer', () => {
  assert.deepEqual(getVisualizersForLearnTopic('greedy'), []);
  assert.deepEqual(getVisualizersForProblemTopic('Hashing'), []);
  assert.deepEqual(getVisualizersForLearnTopic('nope'), []);
});

test('no topic lists the same visualizer twice', () => {
  for (const list of [...Object.values(LEARN_TOPIC_VISUALIZERS), ...Object.values(PROBLEM_TOPIC_VISUALIZERS)]) {
    assert.equal(new Set(list.map((v) => v.id)).size, list.length);
  }
});
