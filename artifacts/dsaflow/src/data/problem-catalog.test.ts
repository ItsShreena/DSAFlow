import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { problems } from '@/data/mock-data';
import { getProblemDetail } from '@/data/problem-details';

// The API server keeps its own allowlist of problems that may be recorded as attempted/solved
// (it cannot import frontend code). This guards against the two lists drifting apart.
test('the backend allowlist equals the set of problems with full content in the frontend', () => {
  const source = readFileSync(resolve(process.cwd(), '../api-server/src/lib/problem-catalog.ts'), 'utf8');
  const list = source.slice(source.indexOf('KNOWN_PROBLEM_IDS'), source.indexOf('];'));
  const backend = [...list.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
  const frontend = problems.filter((problem) => getProblemDetail(problem.id)).map((problem) => problem.id).sort();
  assert.ok(frontend.length > 0);
  assert.deepEqual(backend, frontend);
});

test('every playable problem has what the editor, judge, and AI assistant need', () => {
  for (const problem of problems) {
    const detail = getProblemDetail(problem.id);
    if (!detail) continue;
    assert.ok(detail.starterCode.trim().length > 0, `${problem.id} starter code`);
    assert.ok(detail.testCases.length > 0, `${problem.id} test cases`);
    assert.ok(detail.hints.length > 0, `${problem.id} hints`);
    assert.ok(detail.statement.length > 0, `${problem.id} statement`);
  }
});
