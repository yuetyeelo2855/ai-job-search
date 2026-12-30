// Data source: JSON exports the owner produces in their own browser on
// hk.jobsdb.com via bookmarklet/export.js. JobsDB sits behind Cloudflare
// (headless clients get 403) and robots.txt disallows /api/jobsearch/, so this
// CLI makes ZERO network calls: it ingests, filters, and prints the owner's own
// export files. See SKILL.md for the full disclosure.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, resolve } from "path"

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

// Repo root from cli/src: src -> cli -> jobsdb-search -> skills -> .agents -> root.
export const REPO_ROOT = resolve(import.meta.dir, "../../../../../")
export const DEFAULT_EXPORT_DIR = join(REPO_ROOT, "job_scraper", "exports", "jobsdb")

export interface JobCard {
  id: string
  title: string
  company: string | null
  companyUrl: string | null
  location: string | null
  date: string | null
  url: string
  /** Lower-bound age in days parsed from SEEK-style "9h ago" / "3d ago". */
  postedDaysAgo: number | null
  salary: string | null
  employmentType: string | null
  /** Teaser snippet captured on the search-results card (not a full JD). */
  snippet: string | null
}

/** Export-record schema v1 (bookmarklet output): id/title/url required, rest optional. */
export interface ExportRecord {
  id: string
  title: string
  company?: string | null
  companyUrl?: string | null
  location?: string | null
  date?: string | null
  salary?: string | null
  employmentType?: string | null
  snippet?: string | null
  url: string
}

// Copied verbatim from linkedin-search/cli/src/helpers.ts (prompt-injection output
// boundary): strip characters a reader never sees but a model reading this output
// would - including tag characters (U+E0000-E007F), which can spell out a whole
// hidden instruction. Export content is third-party job-site data.
const INVISIBLE_CHARS =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­؜᠎​-‏‪-‮⁠-⁯︀-️﻿\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu

/** Strip INVISIBLE_CHARS from every string in a result, recursively: the CLI's output boundary. */
export function stripInvisible<T>(value: T): T {
  if (typeof value === "string") return value.replace(INVISIBLE_CHARS, "") as T
  if (Array.isArray(value)) return value.map(stripInvisible) as T
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, stripInvisible(v)])) as T
  }
  return value
}

/**
 * Parse SEEK/JobsDB relative listing dates ("9h ago", "2d ago", "3 weeks ago")
 * into a lower-bound age in days (hours = 0, weeks*7, months*30), mirroring
 * linkedin-search's parsePostedAgo semantics. Word-number dates ("nine hours")
 * yield null rather than a guess.
 */
export function parseJobsdbDate(text: string | null): number | null {
  if (!text) return null
  const m = text.trim().match(/^(\d+)\s*(h|hr|hour|hours|d|day|days|w|wk|week|weeks|m|mo|month|months)\b/i)
  if (!m) return null
  const n = Number(m[1])
  switch (m[2].toLowerCase()) {
    case "h": case "hr": case "hour": case "hours": return 0
    case "d": case "day": case "days": return n
    case "w": case "wk": case "week": case "weeks": return n * 7
    default: return n * 30 // month(s) / m / mo
  }
}

export function toCard(r: ExportRecord): JobCard {
  return {
    id: String(r.id),
    title: r.title,
    company: r.company ?? null,
    companyUrl: r.companyUrl ?? null,
    location: r.location ?? null,
    date: r.date ?? null,
    url: r.url,
    postedDaysAgo: parseJobsdbDate(r.date ?? null),
    salary: r.salary ?? null,
    employmentType: r.employmentType ?? null,
    snippet: r.snippet ?? null,
  }
}

/** Newest *.json in the default export dir by mtime, else null. */
function newestExport(): string | null {
  if (!existsSync(DEFAULT_EXPORT_DIR)) return null
  const files = readdirSync(DEFAULT_EXPORT_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => join(DEFAULT_EXPORT_DIR, f))
  if (files.length === 0) return null
  files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
  return files[0]
}

/** Resolution order: --export <file> > $JOBSDB_EXPORT > newest export in the repo dir. */
export function loadExport(explicit?: string): { file: string; records: ExportRecord[] } {
  let file: string | null = explicit ? resolve(explicit) : process.env.JOBSDB_EXPORT ? resolve(process.env.JOBSDB_EXPORT) : newestExport()
  if (!file || !existsSync(file)) {
    throw new Error(
      `No JobsDB export found${explicit ? `: ${file}` : ` (set --export <file> or $JOBSDB_EXPORT, or drop an export into ${DEFAULT_EXPORT_DIR}) - run bookmarklet/export.js on a hk.jobsdb.com search page first`}`,
    )
  }
  const parsed = JSON.parse(readFileSync(file, "utf8"))
  let records: unknown[] | null = null
  if (Array.isArray(parsed)) records = parsed
  else if (parsed && typeof parsed === "object" && "jobs" in parsed && Array.isArray(parsed.jobs)) records = parsed.jobs
  if (!records) throw new Error(`Export ${file}: expected a JSON array of job records (or {"jobs":[...]}) as written by bookmarklet/export.js`)
  return { file, records: records as ExportRecord[] }
}

/** Client-side keyword filter: every whitespace-separated token must appear in title/company/snippet. */
export function filterByQuery(cards: JobCard[], query?: string): JobCard[] {
  const q = query?.trim()
  if (!q) return cards
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
  return cards.filter((c) => {
    const hay = `${c.title} ${c.company ?? ""} ${c.snippet ?? ""}`.toLowerCase()
    return tokens.every((t) => hay.includes(t))
  })
}
