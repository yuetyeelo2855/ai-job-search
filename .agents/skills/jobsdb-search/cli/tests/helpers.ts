// Test harness: spawn the CLI with a network-blocking preload. The jobsdb CLI
// never fetches, so no fixture server is needed - the preload proves it.

import { dirname, join } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_PATH = join(__dirname, "..", "src", "cli.ts")
export const NO_NETWORK_PRELOAD = join(__dirname, "no-network.ts")

export interface CLIResult {
  exitCode: number
  stdout: string
  stderr: string
}

export async function runCLI(args: string[], preload: string | null = NO_NETWORK_PRELOAD): Promise<CLIResult> {
  const argv = ["bun", "run"]
  if (preload) argv.push("--preload", preload)
  argv.push(CLI_PATH, ...args)

  const proc = Bun.spawn(argv, {
    stdout: "pipe",
    stderr: "pipe",
  })

  const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()])
  const exitCode = await proc.exited

  return { exitCode, stdout: stdout.trim(), stderr: stderr.trim() }
}

export function parseJSON<T = unknown>(result: CLIResult): T {
  if (result.exitCode !== 0) {
    throw new Error(`CLI exited with code ${result.exitCode}. stderr: ${result.stderr}`)
  }
  try {
    return JSON.parse(result.stdout) as T
  } catch {
    throw new Error(`Failed to parse JSON. stdout: ${result.stdout}\nstderr: ${result.stderr}`)
  }
}
