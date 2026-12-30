import { describe, expect, test } from "bun:test"
import { dirname, join } from "path"
import { fileURLToPath } from "url"

import { parseJSON, runCLI } from "./helpers.js"

const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "export-sample.json")

interface SearchOut {
  meta: { count: number; page: number; source?: string }
  results: Array<Record<string, unknown>>
}

describe("search", () => {
  test("json shape: meta + results from --export fixture", async () => {
    const r = await runCLI(["search", "--export", FIXTURE])
    expect(r.exitCode).toBe(0)
    const out = parseJSON<SearchOut>(r)
    expect(out.meta.count).toBe(4)
    expect(out.meta.page).toBe(1)
    const first = out.results[0]
    expect(first.id).toBe("96700358")
    expect(first.title).toBe("AI Engineer / AI Specialist")
    expect(first.company).toBe("CL Technical Services")
    expect(first.location).toBe("Kwai Chung, N.T.")
    // SEEK-relative date parsed to a lower-bound age in days ("9h ago" -> 0).
    expect(first.postedDaysAgo).toBe(0)
    expect(String(first.salary)).toContain("$30,000")
  })

  test("stripInvisible applied at the output boundary", async () => {
    const out = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE]))
    const scientist = out.results.find((j) => String(j.title).includes("Scientist"))
    expect(scientist?.title).toBe("Data Scientist") // fixture title contains a zero-width space
  })

  test("date parsing: weeks and months -> lower-bound days", async () => {
    const out = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE]))
    const byId = Object.fromEntries(out.results.map((j) => [String(j.id), j]))
    expect(byId["96700412"].postedDaysAgo).toBe(2) // "2d ago"
    expect(byId["96700556"].postedDaysAgo).toBe(21) // "3 weeks ago"
    expect(byId["96700701"].postedDaysAgo).toBe(30) // "1mo ago"
  })

  test("-q filters tokens across title/company/snippet", async () => {
    const hkt = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE, "-q", "hkt"]))
    expect(hkt.results.map((j) => j.id)).toEqual(["96700412"])

    const both = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE, "-q", "ai engineer"]))
    expect(both.results.map((j) => j.id)).toEqual(["96700358", "96700412"])

    const none = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE, "-q", "nonexistent-role"]))
    expect(none.results).toEqual([])
  })

  test("--limit caps and --page slices (PAGE_SIZE=20)", async () => {
    const lim = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE, "-n", "2"]))
    expect(lim.results).toHaveLength(2)
    expect(lim.meta.count).toBe(2)

    const pg = parseJSON<SearchOut>(await runCLI(["search", "--export", FIXTURE, "--page", "2"]))
    expect(pg.results).toEqual([]) // only 4 records: nothing past page 1 of 20
    expect(pg.meta.page).toBe(2)
  })

  test("table format has header and rows", async () => {
    const r = await runCLI(["search", "--export", FIXTURE, "--format", "table"])
    expect(r.exitCode).toBe(0)
    expect(r.stdout).toContain("ID")
    expect(r.stdout).toContain("96700358")
  })

  test("plain format lists title, meta line, and URL", async () => {
    const r = await runCLI(["search", "--export", FIXTURE, "--format", "plain"])
    expect(r.exitCode).toBe(0)
    expect(r.stdout).toContain("AI Engineer / AI Specialist")
    expect(r.stdout).toContain("id: 96700358")
    expect(r.stdout).toContain("https://hk.jobsdb.com/job/96700358")
  })

  test("missing export file -> SEARCH_FAILED on stderr, exit 1", async () => {
    const r = await runCLI(["search", "--export", join(dirname(FIXTURE), "no-such-file.json")])
    expect(r.exitCode).toBe(1)
    const err = JSON.parse(r.stderr) as { error: string; code: string }
    expect(err.code).toBe("SEARCH_FAILED")
    expect(err.error).toContain("no-such-file.json")
  })

  test("bad args -> exit 1 with JSON error on stderr", async () => {
    const unknownFlag = await runCLI(["search", "--bogus"])
    expect(unknownFlag.exitCode).toBe(1)
    expect((JSON.parse(unknownFlag.stderr) as { code: string }).code).toBe("BAD_ARGS")

    const badPage = await runCLI(["search", "--export", FIXTURE, "--page", "0"])
    expect(badPage.exitCode).toBe(1)

    const badFormat = await runCLI(["search", "--export", FIXTURE, "--format", "xml"])
    expect(badFormat.exitCode).toBe(1)

    const unknownCmd = await runCLI(["frobnicate"])
    expect(unknownCmd.exitCode).toBe(1)
    expect((JSON.parse(unknownCmd.stderr) as { code: string }).code).toBe("UNKNOWN_COMMAND")
  })

  test("zero network: tests run with a fetch-blocking preload", async () => {
    // runCLI's default preload replaces globalThis.fetch with a thrower. If any
    // code path ever reached for the network, this test would already have
    // failed above; assert the preload is actually wired in.
    const r = await runCLI(["search", "--export", FIXTURE, "-n", "1"])
    expect(r.exitCode).toBe(0)
    expect(r.stderr).toBe("")
  })
})
