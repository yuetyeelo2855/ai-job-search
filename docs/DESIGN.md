# Design & Architecture

## Single Source of Truth
- **`AGENTS.md`** is the canonical root instruction and candidate-profile file. `CLAUDE.md` and `GEMINI.md` are relative symlinks to `AGENTS.md` so Claude Code, Antigravity, Codex, and Gemini CLI share one file without drift. Edit `AGENTS.md` directly (note: tools that atomically replace a symlink target rather than following it should preserve the symlink).
- **`.claude/`** holds the canonical workflow specs:
  - `.claude/commands/*.md` — 13 slash-command specifications.
  - `.claude/skills/` — 3 core skills (`job-application-assistant/` with `01-*.md`–`10-*.md` methodology files, `job-scraper/`, `upskill/`).
  - `.claude/agents/` — 3 read-only/scoped subagents (`posting-fetcher.md`, `posting-scorer.md`, `application-reviewer.md`).
  - `.claude/settings.json` — shared `permissions` (`allow`, `ask`, `deny`) guarded by `tools/security_guards.py`.
- **`.agents/skills/`** — optional portable Agent Skills portal CLIs copied from `community-portals` (none ship upstream).

## Directory Layout
| Path | Role | Git tracking |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` | Canonical profile + agent rules & symlinks | Tracked |
| `.claude/{agents,commands,skills,settings.json}` | Canonical workflows & shared permissions | Tracked |
| `.claude/settings.local.json`, `.claude/projects/` | Machine-local Claude Code overrides & memory | Ignored |
| `cv/`, `cover_letters/`, `templates/` | Stock templates (`main_example.tex`, `cover_example.tex`, `cover.cls`) and registered custom templates | Templates tracked; generated `main_*.*`, `cover_*.*`, `Cover_*.*`, `*.pdf`, `cv/*.txt` ignored |
| `documents/` | Personal source docs, pasted postings, and application archives | Only `README.md` and `.gitkeep` tracked; subfolder contents ignored |
| `tools/` | Stdlib-heavy Python helpers and CI guards (Python >= 3.10, `uv` lockfile) | Tracked |
| `tests/` | Python `unittest` suite covering tools, workflows, and security guards | Tracked |
| `.codegraph/`, `.ua/` | Local code navigation / knowledge graph indexes | Ignored |

## Python Tooling (`tools/` & `salary_lookup.py`)
Managed with `pyproject.toml` and `uv.lock` (`requires-python = ">=3.10"`, zero runtime dependencies; optional extras `pdf = ["pypdf"]`, `salary = ["openpyxl"]`; dev group includes `openpyxl`, `pyyaml`, `commitizen`).
- **State & pipeline:** `job_key.py`, `scrape_state.py`, `rank_state.py`, `story_stats.py`, `html_report.py`, `report_data.py`, `convert_salary_excel.py`, `salary_lookup.py`.
- **Posting fetch & integrity:** `fetch_page.py`, `robots_check.py`, `page_decode.py`, `posting_guard.py`.
- **Document verification:** `verify_pdf.py` (page count + text layer extraction via `pypdf` or `pdftotext`), `verify_layout.py` (orphan/hole/collision checks).
- **Maintenance & CI guards:** `lint_skills.py`, `check_framework_version.py`, `security_guards.py`, `check_upstream_updates.py`, `upstream_triage.py`, `install_portal_clis.py`.

## Framework Versioning
`tools/check_framework_version.py` requires a `framework_version` YAML frontmatter key on `AGENTS.md` and every `.claude/skills/job-application-assistant/*.md`, and requires bumping it whenever non-trivial changes are made to those files.

## Document Compilation
- Stock CV (`cv/main_example.tex`, `moderncv` banking style): **2 pages**, compiled with **`lualatex`**.
- Stock cover letter (`cover_letters/cover_example.tex`, `cover.cls` with Lato/Raleway fonts): **1 page**, compiled with **`xelatex`**.
- Custom templates registered via `/add-template` declare their own compile command in `05-cv-templates.md` / `06-cover-letter-templates.md`.
