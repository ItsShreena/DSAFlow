# Dependency security

## How it is checked

- **On every push and pull request**, CI runs `pnpm audit --prod --audit-level=high`.
  This is a hard gate: it fails the build on any high or critical advisory in code that
  ships to users (runtime dependencies).
- CI also runs a full audit of every dependency, including build and test tooling. That step
  reports findings but does not fail the build, because some tooling advisories have no
  fixed version yet.
- **Dependabot** opens a pull request each week for new versions and security fixes, for both
  npm packages and GitHub Actions. Related packages are grouped.
- The workspace's 1-day minimum release age (`minimumReleaseAge` in `pnpm-workspace.yaml`)
  stays on. It protects against freshly published malicious releases.

## Fixed by pinning (`overrides` in `pnpm-workspace.yaml`)

Each override forces a patched version and stays inside the package's original major version,
so a fix never brings a breaking change. Each line names the advisory it addresses.

| Package | Shipped? | Advisory | Fixed in |
|---|---|---|---|
| proxy-addr | yes (Express) | critical: IP spoofing via trust subnet | 2.0.8 |
| body-parser | yes (Express) | high: DoS via trailing bytes | 2.4.0 |
| qs | yes (Express) | moderate: query parsing | 6.16.1 |
| zod | yes | high: memory exhaustion on oversized constraints | 4.6.6 (major 3 → 4, see below) |
| dompurify | yes (code editor) | high: template bypass | 3.5.0 |
| vite | no (build) | critical: dev server RCE | 7.3.8 |
| cross-spawn, brace-expansion, fast-uri, js-yaml, markdown-it, nanoid, source-map-js | no (build/tooling) | high | patched minor versions |

**Zod 3 → 4.** The only fixed release line is Zod 4, so this was a real major upgrade. Type
checks, all 240 tests, the production builds and the real-browser smoke test (108/108) all pass.

## Accepted, not fixed

These are all in **build and test tooling** (for example the browser used by `pnpm e2e`). None
is in code that runs in production.

- **extract-zip** (high, two advisories): no fixed version exists. It is used by the browser
  downloader inside `puppeteer-core`, which only runs in the test script. Revisit when upstream
  publishes a fix.
- **basic-ftp** (high, and moderates): the fix requires a major-version change inside the
  same browser tool, so it was not forced. Revisit with the next `puppeteer-core` upgrade.
- **Moderate advisories in build tooling** (postcss-selector-parser, minimatch, semver, fast-copy):
  reported by the full audit only.

Production dependencies currently have **zero** known advisories at any severity.

## Keeping this true

1. Read the CI audit output on each run, and act on Dependabot's pull requests.
2. Run `pnpm audit --prod` locally before a release.
3. When an accepted item gets a fix, remove the exception and update this table.
4. Never remove the release-age guard in `pnpm-workspace.yaml`.
