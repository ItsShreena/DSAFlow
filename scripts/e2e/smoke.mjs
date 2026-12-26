// -----------------------------------------------------------------------------
// Real-browser smoke test for DSAFlow. Drives your installed Chrome/Chromium
// through the flows that unit tests can't cover: signing up and in, following
// links, every visualizer's Play/Next/Reset, the code editor, Run and
// "Mark as solved", and layout at six screen widths.
//
//   1. start the API and the web app (see the README "Running locally")
//   2. pnpm e2e
//
// Environment (all optional):
//   E2E_BASE      web app URL                    (default http://localhost:5173)
//   CHROME_PATH   path to a Chrome/Chromium binary (auto-detected if omitted)
//   CHROME_ARGS   extra browser flags, space separated
//   E2E_HEADFUL   set to 1 to watch the browser
//
// It creates a throwaway account with a random email each run. Exit code is 1
// if any check fails, so it can gate a deploy.
// -----------------------------------------------------------------------------
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const BASE = process.env.E2E_BASE || 'http://localhost:5173';
const IGNORE_HOSTS = /fonts\.(googleapis|gstatic)\.com/; // purely cosmetic if blocked/offline
const WIDTHS = [1440, 1280, 1024, 768, 430, 390];
const VISUALIZERS = ['array', 'stack', 'queue', 'linked-list', 'binary-tree', 'heap', 'trie', 'graph', 'recursion', 'binary-search', 'two-pointers', 'merge-sort', 'backtracking'];
const LAYOUT_ROUTES = ['/', '/learn', '/learn/arrays', '/practice', '/practice/two-sum', '/progress', '/profile', '/visualize', '/visualize/binary-search', '/visualize/graph', '/visualize/merge-sort', '/visualize/trie'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; let section = '';
const ok = (name, pass, detail = '') => { results.push({ section, name, pass, detail }); console.log(`${pass ? '  ok  ' : ' FAIL '} ${name}${detail && !pass ? `  — ${detail}` : ''}`); };
const heading = (title) => { section = title; console.log(`\n${title}`); };

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    win32: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'],
  }[process.platform] ?? [];
  return candidates.find(existsSync);
}

async function main() {
  const executablePath = findChrome();
  if (!executablePath) {
    console.error('Could not find Chrome/Chromium. Install it, or set CHROME_PATH to its executable.');
    process.exit(2);
  }
  const health = await fetch(`${BASE}/api/healthz`).then((r) => r.status).catch(() => 0);
  if (health !== 200) {
    console.error(`The app is not reachable at ${BASE} (GET /api/healthz -> ${health || 'no response'}).\nStart the API server and the web app first, or set E2E_BASE.`);
    process.exit(2);
  }

  const extra = (process.env.CHROME_ARGS || '').split(' ').filter(Boolean);
  const browser = await puppeteer.launch({ executablePath, headless: process.env.E2E_HEADFUL ? false : 'shell', args: ['--no-sandbox', ...extra], defaultViewport: { width: 1440, height: 900 } });
  const page = await browser.newPage();
  const problems = [];
  const note = (kind, text) => { if (!IGNORE_HOSTS.test(text)) problems.push(`${kind}: ${text}`.slice(0, 220)); };
  page.on('console', (m) => { if (m.type() === 'error') { const url = m.location()?.url ?? ''; if (IGNORE_HOSTS.test(url)) return; if (url.endsWith('/api/auth/me') && /401/.test(m.text())) return; note('console.error', `${m.text()} ${url.replace(BASE, '')}`); } });
  page.on('pageerror', (e) => note('pageerror', e.message));
  page.on('requestfailed', (r) => note('requestfailed', `${r.method()} ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400 && !(r.status() === 401 && r.url().endsWith('/api/auth/me'))) note(`http ${r.status()}`, `${r.request().method()} ${r.url().replace(BASE, '')}`); });
  const cleanSince = (mark) => problems.slice(mark);

  const path = () => new URL(page.url()).pathname;
  const post = (url, body) => page.evaluate(async (u, b) => (await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status, url, body);
  const stepOf = () => page.evaluate(() => { const m = document.body.innerText.match(/Step (\d+) of (\d+)/); return m ? { cur: +m[1], total: +m[2] } : null; });
  const clickRun = () => page.evaluate(() => { const b = document.querySelector('button.array-run-button') || [...document.querySelectorAll('button')].find((x) => /^\s*Run\b/.test(x.textContent) && !x.disabled); if (!b) return false; b.click(); return true; });
  const goto = (route) => page.goto(BASE + route, { waitUntil: 'networkidle0', timeout: 45000 });
  const email = `e2e${Date.now()}${Math.floor(Math.random() * 1e4)}@example.com`;

  // ---------------------------------------------------------------- AUTH
  heading('Authentication');
  await goto('/');
  ok('a logged-out visit to "/" is sent to the login page', path() === '/login', path());
  await goto('/signup');
  await page.type('[data-testid="input-signup-name"]', 'E2E Tester'); await page.type('[data-testid="input-signup-email"]', email); await page.type('[data-testid="input-signup-password"]', 'password123');
  await page.click('[data-testid="button-signup-submit"]'); await page.waitForFunction(() => !location.pathname.startsWith('/signup'), { timeout: 15000 }).catch(() => {}); await sleep(1000);
  ok('signing up lands on the dashboard', path() === '/', path());
  const dash = await page.$eval('body', (b) => b.innerText.replace(/\s+/g, ' '));
  ok('a brand-new account shows 0 problems solved', /0\s*Problems Solved/i.test(dash), dash.match(/\d+\s*Problems Solved/i)?.[0]);
  await page.reload({ waitUntil: 'networkidle0' }); ok('stays signed in after a reload', path() === '/', path());
  await post('/api/auth/logout', {}); await goto('/practice/two-sum');
  ok('a deep link while logged out goes to /login', path() === '/login', path());
  await page.type('[data-testid="input-login-email"]', email); await page.type('[data-testid="input-login-password"]', 'password123'); await page.click('[data-testid="button-login-submit"]'); await sleep(2500);
  ok('logging in returns you to the page you wanted', path() === '/practice/two-sum', path());

  // ---------------------------------------------------------------- LEARN LINKS
  heading('Learn → Visualize → Practice links');
  await goto('/learn/arrays');
  ok('the topic page shows real progress ("0 / N"), no invented numbers', /Problems solved[\s\S]{0,30}0 \/ \d+/.test(await page.$eval('body', (b) => b.innerText)));
  await page.click('[data-testid="link-topic-sidebar-visualize"]'); await sleep(800); ok('"Visualize Array" opens the array visualizer', path() === '/visualize/array', path());
  await page.click('[data-testid="link-back-to-visualizers"]'); await sleep(600); ok('"Back to visualizers" returns to the landing page', path() === '/visualize', path());
  await goto('/learn/arrays'); await page.click('[data-testid="link-related-problem-two-sum"]'); await sleep(800); ok('a related problem opens that exact problem', path() === '/practice/two-sum', path());

  // ---------------------------------------------------------------- VISUALIZERS
  heading('Visualizers (Run → Next → Play → end → Reset)');
  for (const name of VISUALIZERS) {
    const mark = problems.length; await goto(`/visualize/${name}`); await sleep(400);
    if (name === 'binary-tree') { // loads with a traversal already active
      const s = await stepOf(); ok(`${name}: loads with a runnable traversal`, !!s && s.total > 1, JSON.stringify(s));
    } else {
      const ran = await clickRun(); await sleep(300); const s = await stepOf(); ok(`${name}: Run produces a multi-step run`, ran && !!s && s.total > 1, ran ? JSON.stringify(s) : 'no Run button');
    }
    const s1 = await stepOf(); if (!s1 || s1.total < 2) continue;
    await page.click('[data-testid="button-visualizer-next"]'); await sleep(250); ok(`${name}: Next Step advances`, (await stepOf()).cur === 2);
    await page.click('[data-testid="button-visualizer-reset"]'); await sleep(250);
    if (name !== 'binary-tree') { await clickRun(); await sleep(250); }
    const p0 = await stepOf(); await page.click('[data-testid="button-visualizer-play"]'); await sleep(2800); const p1 = await stepOf();
    ok(`${name}: Play animates on its own`, p1.cur > p0.cur, `${p0.cur} -> ${p1.cur}`);
    for (let i = 0; i < 400; i++) { const n = await page.$('[data-testid="button-visualizer-next"]:not([disabled])'); if (!n) break; await n.click(); }
    const end = await stepOf(); ok(`${name}: reaches the last step`, end.cur === end.total, `${end.cur}/${end.total}`);
    await page.click('[data-testid="button-visualizer-reset"]'); await sleep(250); ok(`${name}: Reset/Restart returns to step 1`, (await stepOf()).cur === 1);
    ok(`${name}: no console errors`, cleanSince(mark).length === 0, cleanSince(mark).join(' | '));
  }

  // ---------------------------------------------------------------- PRACTICE
  heading('Practice (editor, simulated judge, honest progress)');
  const mark = problems.length;
  await page.goto(BASE + '/practice/two-sum', { waitUntil: 'domcontentloaded' });
  const editor = await page.waitForSelector('.monaco-editor, [data-testid="input-code-fallback"]', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('a code editor appears', editor); await sleep(1500);
  ok('the "Simulated judge" notice is shown', !!(await page.$('[data-testid="notice-simulated-execution"]')));
  ok('no error overlay is covering the page', !(await page.$('vite-error-overlay')));
  const progress = () => page.evaluate(async () => (await (await fetch('/api/progress')).json()).problems['two-sum']?.status);
  await page.click('[data-testid="button-run-code"]');
  await page.waitForFunction(() => !/Run your code|Simulating/.test(document.querySelector('[data-testid="text-problem-output"]')?.textContent || ''), { timeout: 15000 }).catch(() => {});
  ok('clicking Run produces output', !/Run your code to see output/.test(await page.$eval('[data-testid="text-problem-output"]', (e) => e.textContent)));
  ok('a simulated run counts only as an attempt', (await progress()) === 'attempted', String(await progress()));
  await page.click('[data-testid="button-mark-solved"]'); await sleep(1500);
  ok('"Mark as solved" marks it solved', (await progress()) === 'solved', String(await progress()));
  ok('no console errors on the practice page', cleanSince(mark).length === 0, cleanSince(mark).join(' | '));

  // ---------------------------------------------------------------- PROFILE
  heading('Profile');
  await goto('/profile'); await page.click('[data-testid="button-edit-profile"]');
  await page.$eval('[data-testid="input-profile-name"]', (i) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'Renamed E2E'); i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('[data-testid="button-save-name"]'); await sleep(1000);
  ok('renaming updates the profile', (await page.$eval('[data-testid="text-profile-name"]', (e) => e.textContent)) === 'Renamed E2E');

  // ---------------------------------------------------------------- LAYOUT
  heading(`Layout at ${WIDTHS.join(' / ')} px (no horizontal overflow, no blank pages)`);
  for (const route of LAYOUT_ROUTES) {
    await page.setViewport({ width: 1440, height: 900 }); await goto(route);
    if (route.startsWith('/practice/')) await page.waitForSelector('.monaco-editor, [data-testid="input-code-fallback"]', { timeout: 60000 }).catch(() => {});
    await sleep(300);
    const bad = [];
    for (const w of WIDTHS) {
      await page.setViewport({ width: w, height: 900 }); await sleep(120);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 1) bad.push(`${w}px (+${over}px)`);
    }
    ok(`${route}`, bad.length === 0 && !(await page.$('vite-error-overlay')), bad.length ? `overflows at ${bad.join(', ')}` : '');
  }
  await browser.close();

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) { console.log('\nFailures:'); for (const f of failed) console.log(` - [${f.section}] ${f.name}${f.detail ? ` — ${f.detail}` : ''}`); process.exit(1); }
}

main().catch((error) => { console.error(error); process.exit(1); });
