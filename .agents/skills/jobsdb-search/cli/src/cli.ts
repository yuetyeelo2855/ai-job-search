// JobsDB search CLI — ingests the owner's browser-made JSON exports (zero network).
import { writeError } from "./helpers.js"
import { runSearch, type SearchOpts } from "./commands/search.js"
import { runDetail, type DetailOpts } from "./commands/detail.js"

const HELP = `Usage: bun run cli.ts <command> [options]

Commands:
  search    Search a JobsDB export file (produced by bookmarklet/export.js)
  detail    Show one job from the same export
  help      This message

search options:
  -q, --query <text>   Filter: every token must appear in title/company/snippet
      --export <file>  Export JSON (default: $JOBSDB_EXPORT, else newest file in
                       job_scraper/exports/jobsdb/)
      --page <n>       1-based page of results (20 per page) [default: 1]
  -n, --limit <n>      Max results to show
      --format <fmt>   json (default) | table | plain

detail options:
  <job-id|url>         Raw ID or an hk.jobsdb.com /job/<id> URL (positional)
      --export <file>  Same resolution order as search
      --format <fmt>   json (default) | plain

Examples:
  bun run cli.ts search -q "AI engineer" --limit 10
  bun run cli.ts detail https://hk.jobsdb.com/job/96700358
`

const KNOWN_FLAGS: Record<string, string[]> = {
  search: ["query", "page", "limit", "format", "export"],
  detail: ["format", "export"],
}

const ALIASES: Record<string, string> = { q: "query", n: "limit", e: "export" }

interface ParsedArgs {
  command?: string
  flags: Record<string, string>
  positionals: string[]
  help?: boolean
}

function parseFlags(args: string[]): ParsedArgs | { error: string } {
  const out: ParsedArgs = { flags: {}, positionals: [] }
  let commandSeen = false
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === "--help" || arg === "-h") {
      out.help = true
      continue
    }
    if (arg.startsWith("--")) {
      const [rawName, inlineValue] = arg.slice(2).split(/=(.*)/s)
      const name = ALIASES[rawName] ?? rawName
      if (!Object.values(KNOWN_FLAGS).flat().includes(name)) return { error: `Unknown flag --${rawName}` }
      if (!commandSeen) commandSeen = true // flags before the command are tolerated
      let value: string | undefined = inlineValue !== undefined ? inlineValue : args[++i]
      if (value === undefined || value.startsWith("--")) return { error: `Missing value for --${name}` }
      out.flags[name] = value
    } else if (arg.startsWith("-") && arg.length > 1) {
      const rawName = arg.slice(1)
      const name = ALIASES[rawName] ?? rawName
      if (!Object.values(KNOWN_FLAGS).flat().includes(name)) return { error: `Unknown flag -${rawName}` }
      const value = args[++i]
      if (value === undefined || value.startsWith("-")) return { error: `Missing value for -${rawName}` }
      out.flags[name] = value
    } else {
      if (!commandSeen && !out.command) out.command = arg
      else out.positionals.push(arg)
    }
  }
  return out
}

function intFlag(flags: Record<string, string>, name: string): number | undefined {
  const raw = flags[name]
  if (raw === undefined) return undefined
  const n = Number(raw)
  if (!Number.isInteger(n) || raw.trim() === "") return undefined
  return n
}

export function main(args: string[]): number {
  const parsed = parseFlags(args)
  if ("error" in parsed) {
    writeError(parsed.error, "BAD_ARGS")
    return 1
  }
  if (parsed.help || !parsed.command) {
    process.stdout.write(HELP)
    return parsed.help ? 0 : 1
  }

  const { command, flags, positionals } = parsed
  if (command === "help") {
    process.stdout.write(HELP)
    return 0
  }

  if (command === "search") {
    const page = intFlag(flags, "page") ?? 1
    const format = flags.format ?? "json"
    if (page < 1) return writeErr("Bad --page", 1, "BAD_ARGS")
    if (!["json", "table", "plain"].includes(format)) return writeErr(`Bad --format "${format}"`, 1, "BAD_ARGS")
    const limit = intFlag(flags, "limit")
    if (flags.limit !== undefined && limit === undefined) return writeErr("Bad --limit", 1, "BAD_ARGS")
    const opts: SearchOpts = { query: flags.query, exportPath: flags.export, page, limit, format: format as SearchOpts["format"] }
    return runSearch(opts)
  }

  if (command === "detail") {
    const format = flags.format ?? "json"
    if (!["json", "plain"].includes(format)) return writeErr(`Bad --format "${format}"`, 1, "BAD_ARGS")
    const id = positionals[0] ?? flags.id
    if (!id) return writeErr("Missing job ID or URL argument", 1, "BAD_ARGS")
    const opts: DetailOpts = { id, exportPath: flags.export, format: format as DetailOpts["format"] }
    return runDetail(opts)
  }

  writeError(`Unknown command "${command}"`, "UNKNOWN_COMMAND")
  return 1
}

function writeErr(message: string, _code: number, code: string): number {
  writeError(message, code)
  return 1
}

if (import.meta.main) {
  process.exit(main(process.argv.slice(2)))
}
