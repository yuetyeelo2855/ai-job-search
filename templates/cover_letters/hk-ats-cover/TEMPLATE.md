# Template: hk-ats-cover

- **Type:** Cover letter
- **Source extension:** .html
- **Engine/toolchain:** weasyprint (HTML/CSS → PDF)
- **Page limit:** 1 page
- **Fonts:** system font stack — "Helvetica Neue", Helvetica, Arial, PingFang SC (must be installed; macOS ships all of them). No bundled font files.
- **Class/packages:** none — plain HTML + embedded CSS; no external assets, no images.

## Compile command

    rm -f <file>.pdf && cd <output dir> && DYLD_LIBRARY_PATH=/opt/homebrew/lib uv run --with weasyprint python -m weasyprint <file>.html <file>.pdf

Run from the output directory (`cover_letters/`), with `<file>` = `cover_<company>_<role>`. WeasyPrint writes nothing but the PDF; there is no `build/` folder.

## Style rules

- **Same design language as hk-ats-cv**: one accent color (`--accent: #1a5fb4`) on the sender-block underline, bullet markers only; everything else black/grey. Decoration under 10% of the page — no images, no background fills.
- **Single column, real text**: ATS parsers read the PDF text layer; never put contact details inside an image or icon.
- **Letter structure**: sender block (name + one contact line) → date → recipient block → `Re:` subject line referencing the exact role title (and job reference when the board shows one) → 3 paragraphs (opening hook / quantified evidence matched to the posting's top requirements / closing with availability) → sign-off. Optional bullet block of ≤3 matching points only when it earns its space.
- **Body scale**: 10pt / line-height 1.45; A4 with `@page` margins 16/17mm. Keep these; cut words, not sizes, to hold one page (HK norm: ≤1 page, ~300–400 words).
- **Date format**: `D Month YYYY` (e.g. 30 December 2026). English, single accent, generous spacing — match the CV so the pair looks like one document set.

## Known pitfalls

- The bare CLI entry (`uv run --with weasyprint weasyprint …`) fails on macOS with `OSError: cannot load library 'libgobject-2.0-0'`. Always invoke `python -m weasyprint` instead.
- `DYLD_LIBRARY_PATH=/opt/homebrew/lib` is **required** (WeasyPrint's PyPI wheel dlopens pango/glib/harfbuzz/fontconfig from Homebrew; `DYLD_FALLBACK_LIBRARY_PATH` does not work). If the libs are missing, install them (`brew install pango glib harfbuzz fontconfig`) or stop and tell the user.
- First run downloads the WeasyPrint wheel (network once, cached after). Rendering is fully local — no letter content leaves the machine.
- The recipient block must name a real person or "Hiring Team" — never leave `[HIRING_MANAGER_OR_TEAM]` pointing at a placeholder in the final PDF (02's research step resolves this).
