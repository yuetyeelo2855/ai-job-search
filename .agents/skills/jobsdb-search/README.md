# jobsdb-search

Zero-network JobsDB HK search skill for ai-job-search. The owner browses
`hk.jobsdb.com` in their own (logged-in) browser and exports job cards to JSON with
a bookmarklet; this skill parses those exports — no scraping, no credentials.

## Why manual-assist

JobsDB HK fronts its pages with a Cloudflare challenge (non-browser clients get
HTTP 403) and its `robots.txt` disallows `/api/jobsearch/`. Automated fetching is
both blocked and against the site's stated machine-access policy, so the portal
ingests owner-made browser exports instead. See `SKILL.md` for the full disclosure.

## Setup (one time, owner only)

1. DevTools → Bookmarks → add a bookmark named `Export JobsDB JSON`.
2. Set its URL to `javascript:` followed by the contents of `bookmarklet/export.js`
   (multi-line is fine).

## Usage

1. Open a JobsDB search page in the browser (e.g.
   `https://hk.jobsdb.com/ai-engineer-jobs`), click the bookmark.
2. Save the downloaded `jobsdb-export-YYYY-MM-DD.json` into
   `job_scraper/exports/jobsdb/` (gitignored), or point the CLI at it with
   `--export`.
3. Run:

```bash
bun run .agents/skills/jobsdb-search/cli/src/cli.ts search -q "AI engineer" --limit 10
bun run .agents/skills/jobsdb-search/cli/src/cli.ts detail https://hk.jobsdb.com/job/96700358
```

Export resolution: `--export <file>` → `$JOBSDB_EXPORT` → newest `*.json` in
`job_scraper/exports/jobsdb/`.

## Layout

```
SKILL.md                 agent-facing instructions (Claude Code / omp skill)
url-reference.md         JobsDB HK URL patterns + robots constraints
bookmarklet/export.js    owner-side browser exporter (reads rendered cards only)
cli/                     TypeScript CLI (Bun): search/detail commands + tests
  src/cli.ts             arg parsing, help, dispatch
  src/helpers.ts         export resolution, date + invisible-char helpers, output formatting
  src/commands/search.ts query filter, pagination, json/table/plain output
  src/commands/detail.ts single-record lookup by id or /job/<id> URL
  tests/                 bun:test suites (fetch-blocked preload, JSON fixtures)
```

## Tests

```bash
cd cli && bun install && bun test
```

All tests run with `globalThis.fetch` replaced by a thrower — the CLI must never
touch the network, and the suite proves it.
