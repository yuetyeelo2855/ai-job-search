# Template: hk-ats-cv

- **Type:** CV
- **Source extension:** .html
- **Engine/toolchain:** weasyprint (HTML/CSS → PDF)
- **Page limit:** 1 page
- **Fonts:** system font stack — "Helvetica Neue", Helvetica, Arial, PingFang SC (must be installed; macOS ships all of them). No bundled font files.
- **Class/packages:** none — plain HTML + embedded CSS; no external assets, no images.

## Compile command

    rm -f <file>.pdf && cd <output dir> && DYLD_LIBRARY_PATH=/opt/homebrew/lib uv run --with weasyprint python -m weasyprint <file>.html <file>.pdf

Run from the output directory (`cv/`), with `<file>` = `main_<company>_<role>`. WeasyPrint writes nothing but the PDF; there is no `build/` folder.

## Style rules

- **One accent color only** (`--accent: #1a5fb4`): name underline, section headings, bullet markers, pill borders. Everything else is black/grey (`--ink`, `--muted`). Never introduce a second accent.
- **Decoration stays under 10% of the page**: no background fills, no images, no icon fonts. Inline SVG is allowed only if it stays this budget — the stock skeleton uses none.
- **Single column, real text**: no layout tables, no text in images — ATS parsers read the PDF text layer.
- **Skills are pill tags** (`.pill` spans, grouped by theme label), never skill bars or rating dots.
- **Entry pattern**: bold role left, muted dates right in one flex row (`.row { display:flex; justify-content:space-between }` + `.role` + `.dates`; WeasyPrint renders floats unpredictably here — keep flex), then `.org` line (`Company · Location`), then `<ul>` bullets. Bullets: verb + scope + quantified result; name the technologies explicitly for ATS keyword match.
- **Section order**: Summary → Skills → Experience → Education (optional Projects / Certifications & Languages after, only when they fit on one page).
- **Type scale**: body 9.8pt / line-height 1.38; name 19pt; section headings 10pt uppercase with 1.2pt letter-spacing. A4, `@page` margins 13/15mm. Keep these; adjust content density (not font size below ~9pt) to hit the page limit.
- **English one-page CV**; date format `Mon YYYY – Mon YYYY` (or `Present`).

## Known pitfalls

- The bare CLI entry (`uv run --with weasyprint weasyprint …`) fails on macOS with `OSError: cannot load library 'libgobject-2.0-0'`. Always invoke `python -m weasyprint` instead — that path loads Homebrew's libraries correctly.
- `DYLD_LIBRARY_PATH=/opt/homebrew/lib` is **required**: WeasyPrint's PyPI wheel dlopens pango/glib/harfbuzz/fontconfig, which are not in macOS's default library search path (Homebrew install). `DYLD_FALLBACK_LIBRARY_PATH` does **not** work for this. If the machine has no Homebrew libs, install them (`brew install pango glib harfbuzz fontconfig`) or stop and tell the user.
- First `uv run --with weasyprint` downloads the wheel (network once; cached afterwards). Rendering is fully local — no document ever leaves the machine.
- Content overflow past one page: cut bullets/entries (per 05's cutting rules), never shrink fonts below the scale above or move to two pages — the page limit is hard.
