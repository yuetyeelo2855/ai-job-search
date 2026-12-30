# Item 82 — ai-job-search HK adaptation: status report

## Phase 1 verdict (runtime)
- Claude Code works with the owner's actual model access via an oMLX bridge: `ANTHROPIC_BASE_URL=http://127.0.0.1:8000` in `~/.claude/settings.json`; verified `claude -p` round-trips against the local model. No Anthropic key, no paid endpoint; CV/personal data stays local or on Google-model paths only.
- Google AI Pro grants Gemini app usage, not raw API quota; the bridge path is the legal/technical route for Claude-Code-style flows. Porting off Claude Code (plain Python + Gemini) was evaluated as fallback; the bridge keeps full skill/slash-command fidelity, so it is the recommended path.

## What was built (commits on branch yuetyeelo2855/jobsearch-hk)
- **Portal skills** (community-portals pattern, Agent Skills format): `linkedin-search` and `jobsdb-search` CLIs under `.agents/skills/`, each with SKILL.md, Bun CLI, tests; wired into the `/scrape` workflow and `job_scraper/seen_jobs.json` state via `tools/scrape_state.py`. LinkedIn runs guest-endpoint (no credentials stored); JobsDB designed for the owner's own logged-in session / manual-assist flows.
- **HK ATS CV + cover-letter templates**: `templates/cv/hk-ats-cv/` and `templates/cover_letters/hk-ats-cover/` (HTML/CSS → WeasyPrint PDF; LaTeX dropped — no TeX on owner's machine, and HTML/CSS gives ATS-safe text plus the owner's design rules: inline SVG+CSS only, pill tags not skill bars, one accent colour, decoration <10%, generous whitespace). Activated as the ACTIVE-TEMPLATE in skills 05/06 per the repo's add-template contract.
- **Scrape state tooling**: `tools/scrape_state.py` candidates/store/history keeps growing job history out of agent context.

## Phase 3 end-to-end dry run (real data, no applications submitted)
- Live search: LinkedIn guest API, "AI engineer", Hong Kong, last 14 days → 10 postings; all 10 detail-fetched, scored/fit-tagged, stored (candidates → store pipeline; 0 skipped).
- Sample output: ONE real posting (A-Field Tech, "Founding AI R&D Engineer", HK) rendered through the new templates with placeholder profile data → CV 1 page, cover letter 1 page, visually verified.

## Verification
- `tools/lint_skills.py`: OK (5 skills, 13 commands).
- Bun CLI tests: linkedin-search and jobsdb-search both 0 fail.
- Repo suite (CI command): `uv run --locked python -m unittest discover -s tests -t .` → 1291 tests, OK (3 skipped).

## Blocker
- Push needs a fork under yuetyeelo2855: none exists yet and the worker's `gh` PAT lacks fork scope, so `gh repo fork` cannot create one. Coordinator action needed (create the fork or grant scope); branch is committed locally and ready to push.