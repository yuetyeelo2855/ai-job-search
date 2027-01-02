# Product Overview: AI Job Search

## Purpose
`ai-job-search` is a universal, local-first, template-based job application framework built on Claude Code. Users fork it (typically into a **private** repo, because `/setup` writes personal data into tracked files) and run a structured workflow from profile setup to tracked application outcomes.

## Core Lifecycle
1. **`/setup`** — Populates the candidate profile (`AGENTS.md` / `CLAUDE.md` symlink, `.claude/skills/job-application-assistant/*.md`, `cv/main_example.tex`, `search-queries.md`) from `documents/`, a pasted CV, or an interview.
2. **`/scrape`** — Searches configured job portals (via `.agents/skills/*` CLIs copied from [community-portals](https://github.com/ai-job-search-dev/community-portals) or WebSearch fallback) and deduplicates results into `job_scraper/seen_jobs.json`.
3. **`/rank`** — Batch-scores newly scraped postings against the evaluation rubric in `04-job-evaluation.md` and returns a ranked shortlist.
4. **`/apply`** — Gates untrusted posting text with `tools/posting_guard.py`, evaluates fit, runs a drafter–reviewer loop for tailored CV and cover letter, compiles PDFs (`lualatex` / `xelatex` or custom template), checks layout and ATS text layer, and archives the application.
5. **`/interview`** — Produces stage-specific prep packs and runs mock interviews from archived application materials.
6. **`/outcome`** — Records application results in `job_search_tracker.csv` and `documents/applications/<company>_<role>/outcome.md`, and drafts follow-ups.

## Supporting Commands & Skills
- **Skills (`.claude/skills/`):** `job-application-assistant`, `job-scraper` (`/scrape`), `upskill` (`/upskill`).
- **Commands (`.claude/commands/`):** `/setup`, `/rank`, `/apply`, `/interview`, `/outcome`, `/gmail-sync`, `/notion-sync`, `/html-report`, `/story`, `/expand`, `/add-template`, `/add-portal`, `/reset`.
- **Standalone tools:** `salary_lookup.py` (BYO data via `tools/convert_salary_excel.py`; see [tools/README_SALARY_TOOL.md](../tools/README_SALARY_TOOL.md)).

## Upstream Scope & Non-Goals
Per [CONTRIBUTING.md](../CONTRIBUTING.md), upstream remains:
- **Market-agnostic:** No country-specific portals or salary datasets ship in-tree; portal CLIs live in `community-portals`.
- **Person-agnostic:** Tracked template files retain `[PLACEHOLDER]` tokens (enforced by CI's `placeholder-integrity` job on upstream).
- **Single-source:** Markdown specs in `.claude/` are the workflow implementation; parallel harness copies are avoided.
