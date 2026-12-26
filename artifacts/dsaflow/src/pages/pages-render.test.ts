import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { Router } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createServer, type ViteDevServer } from 'vite';

// -----------------------------------------------------------------------
// Render tests: every route is server-rendered (no browser needed) through the
// project's own Vite config, so imports, aliases and JSX behave exactly as in
// the app. They catch render-time crashes and pin down behaviours that were
// real bugs — invented progress, fake buttons, dead links, dishonest labels.
// They do NOT cover clicks, timers or visual layout (see docs/QA_CHECKLIST.md).
// -----------------------------------------------------------------------

let server: ViteDevServer;
let AuthProvider: ComponentType<{ children?: unknown }>;

const strip = (html: string) => html.replace(/<!-- -->/g, '');
const VISUALIZERS = ['array', 'stack', 'queue', 'linked-list', 'binary-tree', 'heap', 'trie', 'graph', 'recursion', 'binary-search', 'two-pointers', 'merge-sort', 'backtracking'];
const REWIND_PAGES = new Set(['backtracking', 'binary-search', 'binary-tree', 'graph', 'merge-sort', 'recursion', 'two-pointers']);

async function render(page: string, path: string): Promise<string> {
  const Page = (await server.ssrLoadModule(`/src/pages/${page}.tsx`)).default as ComponentType;
  return strip(
    renderToString(
      createElement(QueryClientProvider, { client: new QueryClient() },
        createElement(Router, { ssrPath: path },
          createElement(AuthProvider, null, createElement(Page)))),
    ),
  );
}

before(async () => {
  process.env['PORT'] = '5199';
  process.env['BASE_PATH'] = '/';
  server = await createServer({
    configFile: './vite.config.ts',
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    ssr: { noExternal: ['@monaco-editor/react'] }, // Monaco's CJS default export needs Vite's interop under Node
  });
  AuthProvider = (await server.ssrLoadModule('/src/lib/auth-context.tsx')).AuthProvider;
});

after(async () => { await server.close(); });

describe('every route renders without crashing or leaking undefined/NaN', () => {
  const routes: Array<[string, string]> = [
    ['dashboard', '/'], ['learn', '/learn'], ['topic', '/learn/arrays'], ['topic', '/learn/greedy'], ['topic', '/learn/nope'],
    ['practice', '/practice'], ['problem-detail', '/practice/two-sum'], ['problem-detail', '/practice/edit-distance'], ['problem-detail', '/practice/zzz'],
    ['progress', '/progress'], ['profile', '/profile'], ['visualize', '/visualize'], ['login', '/login'], ['signup', '/signup'], ['not-found', '/nowhere'],
    ...VISUALIZERS.map((name): [string, string] => [`${name}-visualizer`, `/visualize/${name}`]),
  ];
  for (const [page, path] of routes) {
    test(path, async () => {
      const html = await render(page, path);
      assert.ok(html.length > 100, 'rendered almost nothing');
      const visible = html.replace(/data-testid="[^"]*"/g, '').replace(/style="[^"]*"/g, '');
      assert.doesNotMatch(visible, /\bundefined\b|\bNaN\b|\[object Object\]/);
    });
  }
});

describe('Learn and topic pages show REAL progress only (regression: invented percentages)', () => {
  test('Learn cards say "Problems solved 0 / N" and carry no static percentages', async () => {
    const html = await render('learn', '/learn');
    assert.match(html, /Problems solved<\/span><strong>0 \/ 12/);
    assert.doesNotMatch(html, /(72|48|35|24|60|18)%/);
  });

  test('a brand-new account shows ZERO completed lessons (no invented check-marks) and the real solved count', async () => {
    const html = await render('topic', '/learn/arrays');
    assert.match(html, /0 of \d+ lessons completed/);
    assert.doesNotMatch(html, /topic-lesson-number complete/);
    assert.doesNotMatch(html, /aria-label="completed"/);
    assert.match(html, /Mark lesson complete/);
    assert.match(html, /Problems solved<\/span><strong>0 \/ 12/);
  });

  test('Learn cards show real lesson counts starting at 0', async () => {
    const html = await render('learn', '/learn');
    assert.match(html, /data-testid="text-lessons-arrays"><strong>0\/\d+<\/strong> lessons/);
  });
});

describe('Learn → Visualize → Practice links', () => {
  test('Arrays links to its visualizers and to the SPECIFIC related problems', async () => {
    const html = await render('topic', '/learn/arrays');
    assert.match(html, /href="\/visualize\/array"/);
    for (const id of ['array', 'binary-search', 'two-pointers', 'merge-sort']) assert.ok(html.includes(`link-topic-visualizer-${id}`), id);
    assert.match(html, /href="\/practice\/two-sum"/);
  });

  test('a topic without a visualizer falls back to the landing page, honestly labelled', async () => {
    const html = await render('topic', '/learn/greedy');
    assert.match(html, /Browse visualizers/);
    assert.doesNotMatch(html, /list-topic-visualizers/);
  });

  test('an unknown topic shows a not-found state with a way back', async () => {
    const html = await render('topic', '/learn/nope');
    assert.match(html, /Topic not found/);
    assert.match(html, /href="\/learn"/);
  });

  test('problem pages link to the visualizer for their pattern', async () => {
    assert.match(await render('problem-detail', '/practice/two-sum'), /link-problem-visualizer-array/);
    assert.match(await render('problem-detail', '/practice/valid-parentheses'), /href="\/visualize\/stack"/);
    assert.match(await render('problem-detail', '/practice/course-schedule'), /link-problem-visualizer-graph/);
  });
});

describe('Practice is honest about the simulated judge (regression)', () => {
  test('the notice, the Simulated badge, and the "Mark as solved" row are present', async () => {
    const html = await render('problem-detail', '/practice/two-sum');
    assert.match(html, /notice-simulated-execution/);
    assert.match(html, /Runs count as attempts/);
    assert.match(html, /badge-simulated-output/);
    assert.match(html, /data-testid="button-mark-solved"/);
    assert.doesNotMatch(html, /Progress is still recorded/);
  });

  test('an unknown problem shows not-found and no solve controls', async () => {
    const html = await render('problem-detail', '/practice/zzz');
    assert.match(html, /empty-problem-detail/);
    assert.doesNotMatch(html, /button-mark-solved/);
  });
});

describe('Profile has no fake controls (regression)', () => {
  test('nothing that only pretended to work remains', async () => {
    const html = await render('profile', '/profile');
    for (const fake of ['Save changes', 'Daily practice reminders', 'Weekly progress recap', 'button-change-email', 'button-edit-study-goal', 'button-open-help', '5 focused hours']) {
      assert.ok(!html.includes(fake), `still renders "${fake}"`);
    }
  });

  test('the real controls are present', async () => {
    const html = await render('profile', '/profile');
    for (const id of ['button-edit-profile', 'form-change-password', 'input-current-password', 'input-new-password', 'input-confirm-password', 'toggle-compact-rows', 'select-weekly-goal', 'button-profile-logout']) {
      assert.ok(html.includes(id), `missing ${id}`);
    }
    assert.match(html, /role="switch"/);
    assert.match(html, /Practice runs are simulated/);
  });
});

describe('the Visualize landing page', () => {
  test('exposes 13 working destinations, no dead "Coming soon" cards, and both categories', async () => {
    const html = await render('visualize', '/visualize');
    const targets = new Set([...html.matchAll(/href="(\/visualize\/[a-z-]+)"/g)].map((m) => m[1]));
    assert.equal(targets.size, 13);
    assert.doesNotMatch(html, /Coming soon/);
    assert.match(html, /Data Structures/);
    assert.match(html, /Algorithms &amp; Patterns/);
  });
});

describe('every visualizer page has working navigation, controls and accessible markup', () => {
  for (const name of VISUALIZERS) {
    test(name, async () => {
      const html = await render(`${name}-visualizer`, `/visualize/${name}`);
      assert.match(html, /visualizer-back-link/);
      assert.match(html, /Play/);
      assert.match(html, /Next Step/);
  for (const match of html.matchAll(/<button\b[^>]*role="tab"[^>]*>/g)) {assert.match(match[0], /aria-selected="(true|false)"/, 'tab is missing aria-selected state');}
      assert.match(html, /aria-live="polite"/, 'step messages are not announced');
      const label = html.match(/button-visualizer-reset[^>]*>.*?(Reset|Restart)<\/button>/)?.[1];
      assert.equal(label, REWIND_PAGES.has(name) ? 'Restart' : 'Reset', 'reset button label does not match what it does');
    });
  }
});
