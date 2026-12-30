import { loadExport, stripInvisible, toCard, writeError } from "../helpers.js"

export interface DetailOpts {
  id: string
  exportPath?: string
  format: "json" | "plain"
}

const JOBSDB_HOST = /(^|\.)jobsdb\.com$/i

/**
 * Accept a raw JobsDB job ID or an hk.jobsdb.com /job/<id> URL (any jobsdb.com
 * host, with or without scheme). URLs on other hosts are rejected via real URL
 * parsing, so look-alike hosts and userinfo tricks fall on the reject side.
 */
export function normalizeId(input: string): string | null {
  const trimmed = input.trim()
  if (/^\d{5,}$/.test(trimmed)) return trimmed

  const hasScheme = /^https?:\/\//i.test(trimmed)
  if (hasScheme || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) {
    let parsed: URL
    try {
      parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`)
    } catch {
      return null
    }
    if (!JOBSDB_HOST.test(parsed.hostname)) return null
    const path = parsed.pathname.match(/^\/job\/(\d{5,})/)
    return path ? path[1] : null
  }
  return null
}

export function runDetail(opts: DetailOpts): number {
  const id = normalizeId(opts.id)
  if (!id) {
    writeError(`Could not parse a JobsDB job ID from "${opts.id}"`, "BAD_ID")
    return 1
  }
  try {
    const { records } = loadExport(opts.exportPath)
    const found = records.find((r) => r && String(r.id) === id)
    if (!found) {
      writeError(`Job ${id} not found in the current export - re-run bookmarklet/export.js on a search page that shows it`, "NOT_FOUND")
      return 1
    }
    const job = stripInvisible(toCard(found))

    if (opts.format === "plain") {
      const lines = [
        job.title,
        `${job.company || "—"} · ${job.location || "—"}`,
        job.salary ? `Salary: ${job.salary}` : "",
        job.employmentType ? `Employment: ${job.employmentType}` : "",
        job.date ? `Listed: ${job.date}${job.postedDaysAgo !== null ? ` (~${job.postedDaysAgo}d ago)` : ""}` : "",
        "",
        job.snippet || "(no snippet captured)",
        "",
        "(The export captures the search-page teaser only; open the URL below in your",
        " browser for the full description and apply button.)",
        "",
        `URL: ${job.url}`,
      ].filter((l) => l !== "")
      process.stdout.write(lines.join("\n") + "\n")
    } else {
      process.stdout.write(JSON.stringify(job, null, 2) + "\n")
    }
    return 0
  } catch (e) {
    writeError(e instanceof Error ? e.message : String(e), "DETAIL_FAILED")
    return 1
  }
}
