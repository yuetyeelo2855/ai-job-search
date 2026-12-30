import { describe, expect, test } from "bun:test"
import { dirname, join } from "path"
import { fileURLToPath } from "url"

import { parseJSON, runCLI } from "./helpers.js"

const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "export-sample.json")

describe("detail", () => {
  test("numeric id -> json record from the export", async () => {
    const r = await runCLI(["detail", "96700358", "--export", FIXTURE])
    expect(r.exitCode).toBe(0)
    const job = parseJSON<Record<string, unknown>>(r)
    expect(job.id).toBe("96700358")
    expect(job.title).toBe("AI Engineer / AI Specialist")
    expect(job.employmentType).toBe("Full time")
  })

  test("jobsdb URL with query string resolves to the id", async () => {
    const r = await runCLI(["detail", "https://hk.jobsdb.com/job/96700412?ref=search-standalone&origin=*", "--export", FIXTURE])
    expect(r.exitCode).toBe(0)
    const job = parseJSON<Record<string, unknown>>(r)
    expect(job.company).toBe("HKT")
  })

  test("plain format shows salary, employment, and URL", async () => {
    const r = await runCLI(["detail", "96700412", "--export", FIXTURE, "--format", "plain"])
    expect(r.exitCode).toBe(0)
    expect(r.stdout).toContain("Salary: $40,000 – $60,000 per month")
    expect(r.stdout).toContain("Employment: Full time")
    expect(r.stdout).toContain("URL: https://hk.jobsdb.com/job/96700412")
  })

  test("URLs on other or look-alike hosts -> BAD_ID, exit 1", async () => {
    for (const url of ["https://evil.com/job/96700358", "https://jobsdb.com.evil.io/job/96700358", "https://linkedin.com@evil.io/job/96700358"]) {
      const r = await runCLI(["detail", url, "--export", FIXTURE])
      expect(r.exitCode).toBe(1)
      const err = JSON.parse(r.stderr) as { code: string }
      expect(err.code).toBe("BAD_ID")
    }
  })

  test("id absent from the export -> NOT_FOUND, exit 1", async () => {
    const r = await runCLI(["detail", "99999999", "--export", FIXTURE])
    expect(r.exitCode).toBe(1)
    const err = JSON.parse(r.stderr) as { code: string }
    expect(err.code).toBe("NOT_FOUND")
  })

  test("missing export file -> DETAIL_FAILED on stderr, exit 1", async () => {
    const r = await runCLI(["detail", "96700358", "--export", join(dirname(FIXTURE), "no-such-file.json")])
    expect(r.exitCode).toBe(1)
    const err = JSON.parse(r.stderr) as { error: string; code: string }
    expect(err.code).toBe("DETAIL_FAILED")
    expect(err.error).toContain("no-such-file.json")
  })

  test("missing id argument -> BAD_ARGS, exit 1", async () => {
    const r = await runCLI(["detail", "--export", FIXTURE])
    expect(r.exitCode).toBe(1)
    const err = JSON.parse(r.stderr) as { code: string }
    expect(err.code).toBe("BAD_ARGS")
  })
})
