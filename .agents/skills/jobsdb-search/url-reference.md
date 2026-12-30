# JobsDB HK URL reference

Base: `https://hk.jobsdb.com`

## Search result URLs (what the owner opens in their browser)

| Pattern | Meaning |
|---------|---------|
| `https://hk.jobsdb.com/<keywords>-jobs` | keyword search, all job types |
| `https://hk.jobsdb.com/<keywords>-full-time-jobs` | full time only |
| `https://hk.jobsdb.com/<keywords>-part-time-jobs` | part time only |
| `https://hk.jobsdb.com/<keywords>-contract-temp-jobs` | contract / temporary |
| `https://hk.jobsdb.com/<keywords>-jobs-in-<classification>` | keyword within a job classification (e.g. `-in-engineering`) |

Keywords are lowercase, hyphen-separated (`ai-engineer-jobs`). The exact result
pages the owner can open are whatever their browser session renders; this skill never
constructs or fetches them itself — see SKILL.md "deviation disclosure".

## Posting URLs

- Canonical job page: `https://hk.jobsdb.com/job/<id>` (e.g. `/job/96700358`).
- Tracked with query params (`?ref=...&origin=...`) — the CLI strips everything but
  `/job/<id>` when resolving ids from URLs.
- Company pages (linked from cards): `https://hk.jobsdb.com/companies/<slug>`.

## robots.txt constraints (why the bookmarklet exists)

`https://hk.jobsdb.com/robots.txt` disallows `/api/jobsearch/` (the search backend)
and serves a Cloudflare challenge to non-browser clients. All access in this skill is
owner-driven browser export → local JSON parse; no automated fetching.
