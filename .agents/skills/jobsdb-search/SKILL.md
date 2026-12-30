---
name: jobsdb-search
description: "Search and retrieve job postings on JobsDB HK (hk.jobsdb.com). Use when the user wants to find jobs, browse openings, or get job details on JobsDB. Zero-network: the owner exports postings from their own logged-in browser session (bookmarklet); this skill parses those exports."
metadata: {"version":"1.0.0","author":"ai-job-search community","website":"https://hk.jobsdb.com"}
context: fork
allowed-tools: Bash(bun run .agents/skills/jobsdb-search/cli/src/cli.ts *)
---

# JobsDB Search (owner-browser exports, zero network)

⚠️ **Personal use only — read before proceeding.**

1. JobsDB serves a Cloudflare challenge to non-browser clients; headless/API access
   fails with HTTP 403. JobsDB's `robots.txt` also disallows `/api/jobsearch/`.
   This skill therefore never fetches JobsDB itself — it only parses JSON exports the
   owner produced in their own browser. The agent must not attempt to bypass that with
   scraping headers, proxies, or automation logins.
2. Do not ask for JobsDB credentials. If a login is required, the owner performs it in
   their own browser; any account handling follows the repo's credential rules (passwords
   only via the owner, Bitwarden pointer for non-primary logins).

## Why no direct scraping (deviation disclosure)

The upstream community-portals scrapers assume plain-HTML job boards. JobsDB HK is
Cloudflare-gated and its search API path is disallowed by robots.txt, so the honest
adaptation is a manual-assist flow:

1. Owner opens `https://hk.jobsdb.com/<keywords>-jobs` (or full-time / part-time /
   contract-temp variants) in their browser.
2. Owner runs the bookmarklet `bookmarklet/export.js` → downloads a JSON export file
   (or drops it into `job_scraper/exports/jobsdb/`).
3. Agent ingests that file with the CLI below — no network involved at any step.

The bookmarklet reads only the publicly-rendered job cards on a page the owner is
already viewing. It stores nothing and sends nothing anywhere; the JSON lands in the
owner's Downloads folder (or `job_scraper/exports/jobsdb/`, which is gitignored).

Query syntax: `-q` takes ONE shell-quoted string; every whitespace-separated token must appear (case-insensitive substring) in title/company/snippet, AND-ed together. Pass `-q "AI engineer"` as a single argument — unquoted `AI engineer` sends only `AI`.
## Workflow (agent steps)

1. If the owner has not exported yet, tell them: open their JobsDB search in the
   browser, click the `Export JobsDB JSON` bookmarklet (setup: paste the contents of
   `.agents/skills/jobsdb-search/bookmarklet/export.js` as a new bookmark's URL), and
   save/confirm the export. One page = one export (30 cards max); repeat per search
   page they want covered.
2. Export resolution order: `--export <file>` → `$JOBSDB_EXPORT` → newest
   `*.json` under `job_scraper/exports/jobsdb/` (repo root; gitignored).
3. Search and rank:

```bash
bun run .agents/skills/jobsdb-search/cli/src/cli.ts search -q "AI engineer" --limit 20
bun run .agents/skills/jobsdb-search/cli/src/cli.ts search --format table   # all recent
```

Flags: `-q/--query` (every token must appear in title/company/snippet), `--page`
(1-based, 20 per page over the export's card order), `-n/--limit`, `--format
json|table|plain`, `--export <file>`.

4. Details for one posting:

```bash
bun run .agents/skills/jobsdb-search/cli/src/cli.ts detail https://hk.jobsdb.com/job/96700358
bun run .agents/skills/jobsdb-search/cli/src/cli.ts detail 96700358 --format plain
```

Accepts a raw numeric id or an `hk.jobsdb.com` `/job/<id>` URL (host must end in
`jobsdb.com`; look-alike hosts are rejected).

## Output semantics (consumed by /scrape, /apply)

- Records keep the export's fields: `id`, `title`, `company?`, `companyUrl?`,
  `location?`, `date?` (JobsDB relative text like "9h ago"), `salary?`,
  `employmentType?`, `snippet?`, `url`.
- The CLI adds derived fields: `postedDaysAgo` (lower bound in days — a same-day
  "9h ago" posting is `0`, never negative) and normalized invisible-character-free
  strings.
- JSON output shape: `{ "meta": { "count", "page", "source" }, "results": [...] }`
  for `search`; a single record object for `detail`.

## Ranking / applying downstream

These results feed the same scoring pipeline as other portals: pass them to
`tools/scrape_state.py` / ranking helpers exactly like LinkedIn results (same record
shape: id/title/company/location/url). Applications are prepared by `/apply` and
submitted only after explicit owner approval — never from this skill.

## CLI help & tests

```bash
bun run .agents/skills/jobsdb-search/cli/src/cli.ts help
cd .agents/skills/jobsdb-search/cli && bun test          # network-blocked fixtures only
```
