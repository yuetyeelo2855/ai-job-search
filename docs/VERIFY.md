# Verification Guide

All commands below come directly from [.github/workflows/ci.yml](../.github/workflows/ci.yml) and [CONTRIBUTING.md](../CONTRIBUTING.md).

## Standard CI Checks (Python / Config)
Run with [`uv`](https://docs.astral.sh/uv/) (preferred, uses `uv.lock`):

```bash
uv run --locked tools/lint_skills.py
uv run --locked tools/check_framework_version.py
uv run --locked tools/security_guards.py
uv run --locked python -m unittest discover -s tests -t . -v
```

Without `uv` (requires dev group deps `openpyxl`, `pyyaml`, `commitizen` for `lint_skills.py` and full tests):

```bash
python3 tools/security_guards.py   # stdlib only
python3 tools/lint_skills.py       # requires PyYAML
python3 tools/check_framework_version.py
python3 -m unittest discover -s tests -t . -v
```

To verify zero-dev-package compatibility (matches CI job `python-tests-no-dev`):

```bash
uv run --locked --no-default-groups --extra salary python -m unittest discover -s tests -t . -v
```

## Agent Config & Symlink Hygiene
```bash
test -L CLAUDE.md && test "$(readlink CLAUDE.md)" = "AGENTS.md"
test -L GEMINI.md && test "$(readlink GEMINI.md)" = "AGENTS.md"
python3 -m json.tool .claude/settings.json > /dev/null
git ls-files AGENTS.md CLAUDE.md GEMINI.md .claude/agents .claude/commands .claude/skills .claude/settings.json
git check-ignore -v .claude/settings.local.json .codegraph/ .ua/ .env .env.local .mcp.json
```

## Generated Application PDFs (per `/apply`)
When generating a CV or cover letter (requires LaTeX `lualatex` and `xelatex`, plus optional `pypdf` or `pdftotext`):
- Compile CV with `lualatex` (must be exactly **2 pages**, no orphaned `\cventry` titles).
- Compile cover letter with `xelatex` (must be exactly **1 page**, consistent bullet font).
- Extract and inspect the CV text layer:
  ```bash
  python3 tools/verify_pdf.py cv/main_<company>_<role>.pdf --dump-text cv/main_<company>_<role>.txt
  python3 tools/verify_layout.py cv/main_<company>_<role>.pdf
  ```

## Portal CLIs (only when installed under `.agents/skills/`)
No portal CLI ships in this repo. If one is copied in:
```bash
cd .agents/skills/<portal>/cli
bun install --ignore-scripts
bun run typecheck
bun test   # if tests/*.test.ts exists
```

## Local Code Navigation Index
If `codegraph` is installed locally (kept untracked via `.gitignore`):
```bash
codegraph init -y     # or `codegraph index` to rebuild
codegraph status
```

## Gotchas / Guardrails
- **`tools/check_framework_version.py`:** Modifying `AGENTS.md` or `.claude/skills/job-application-assistant/*.md` fails CI unless `framework_version` in YAML frontmatter is bumped.
- **`tools/security_guards.py`:** Adding un-allowlisted `.gitignore` negations (`!pattern`), symlinking `.gitignore` or anything under `.agents/`, or adding keys/hooks/allow entries to `.claude/settings.json` fails CI.
- **No `CHANGELOG.md` edits:** `CHANGELOG.md` is frozen; PR titles follow Conventional Commits (`uv run --locked cz bump --get-next` previews the next version).
