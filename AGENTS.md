# Agent guide

For any AI coding tool (Claude Code, Codex, Cursor, Copilot, …). Read this
first; it replaces exploring the repo. Current status and backlog:
[HANDOVER.md](HANDOVER.md). Project intro: [README.md](README.md).

Body Explorer is a 3D atlas of the human body for families: a static web app
(Svelte 5, three.js, Vite, PWA) plus an offline model pipeline (Blender,
glTF-Transform). No backend, no secrets, no environment variables.

## Commands

| Command | What it does | Cost |
| --- | --- | --- |
| `npm run check` | Type check (svelte-check) | light |
| `npm test` | Unit tests (vitest, `tests/*.test.ts`) | light |
| `npm run build` | Production build into `dist/` | light |
| `npm run test:e2e` | Playwright against the build; run `npm run build` first | heavy |
| `npm run screenshot` | README screenshots from the build | heavy |
| `npm run models` | Fetch source, Blender export, optimise | very heavy |
| `npm run models:female` | Female parts: download, fit, optimise (no Blender) | light |
| `npm run parts -- <text>` | Look up parts in the catalogue | light |

Run heavy jobs one at a time. CI (`.github/workflows/ci.yml`) runs check, unit
tests, build and the browser tests, and deploys `main` to GitHub Pages.

## Do not read these files

They are large, generated or binary. Reading or grepping them wastes context.
`.ignore` already keeps them out of ripgrep results.

| File | Size | Use instead |
| --- | --- | --- |
| `public/models/parts.json` | 566 kB, one line | `npm run parts -- milz`; shape is in `src/lib/data/catalogue.ts` |
| `content/review/names.csv` | 112 kB, generated | `npm run parts`; never edit by hand |
| `content/names/curated.json` | 36 kB | grep for one name: `"English name": { "de": "…" }` |
| `package-lock.json` | 273 kB | `npm ls <package>` |
| `public/models/*.glb`, `docs/screenshots/*.png` | binary | – |
| `.cache/`, `dist/`, `node_modules/` | not in git | – |

## Where things are

| To change… | Open |
| --- | --- |
| App state, wiring between panels and viewer | `src/App.svelte` |
| Camera, lights, tap handling, highlight, fly-to | `src/lib/viewer/Viewer.ts` |
| Model loading, show/hide, picking (BatchedMesh) | `src/lib/viewer/BodyModel.ts` |
| Man / woman switch (off for visitors, `?frau` shows it) | `src/lib/data/features.ts`; `src/lib/ui/BodySwitch.svelte`; state and `setBody` in `src/App.svelte` |
| Which parts only one body has | `pipeline/config/female.json` (`parts`, `maleOnly`), then `npm run models:female` |
| System buttons / list of parts / part card / search field / about | `src/lib/ui/SystemRail.svelte`, `PartList.svelte`, `PartCard.svelte`, `SearchBox.svelte`, `AboutSheet.svelte` |
| Game and tour panel, and the menu that starts them | `src/lib/ui/PlayBar.svelte`, `PlayMenu.svelte` |
| Texts of the tours and the game (medical content) | `content/play/tours.json`, `content/play/game.json`; types in `src/lib/data/play.ts` |
| Short texts on the part card (medical content, two depths) | `content/texts/parts.json`; lookup in `src/lib/data/texts.ts`; checked by `tests/texts.test.ts` |
| Links to a part (`#spleen`, `#milz`) | `src/lib/data/partLinks.ts` |
| Interface texts (German and English), language button DE / EN / LA | `src/lib/i18n.svelte.ts` |
| Which name a part shows (LA: Latin names, German interface) | `src/lib/data/names.ts` |
| Search ranking and umlaut folding | `src/lib/search.ts` |
| System order, labels, icons, visible at start | `src/lib/data/systems.ts` |
| Colours and shared look of the panels | `src/app.css` (each component has its own `<style>`) |
| A German name | `content/names/curated.json`, then `npm run models:optimize` |
| What is exported from the source file | `pipeline/config/export.json` |
| Part → system, merges, renames, triangle budget | `pipeline/config/systems.json` |
| Part colours | `pipeline/config/palette.json` |
| Offline caching, manifest | `vite.config.ts` |

Data flow: `pipeline/fetch-source.mjs` → `pipeline/run-blender.mjs`
(+ `pipeline/blender/export_systems.py`) → `.cache/raw/` →
`pipeline/optimize.mjs` → `public/models/*.glb` + `parts.json` +
`content/review/names.csv`. The app fetches `parts.json`, then the `.glb`
files of the systems that start visible; the rest load on first use.

The female body is the same body with a few parts swapped.
`pipeline/female.mjs` reads Human Reference Atlas files (already glTF) and
writes `public/models/female.glb` and `parts-female.json`; it needs
`parts.json` but no Blender. `loadCatalogue()` merges the two: a `Part` with
`body` belongs to one body only, `twin` names the part that takes its place in
the other (pelvic bones). Run it again after a full `npm run models`.

## Rules

- Medical content must be correct. German names are shown only from
  `content/names/curated.json`; never generate or harvest them unreviewed.
- Models are CC BY-SA 4.0 with upstream credits in `public/models/LICENSE.md`.
  Do not add geometry with a non-commercial or unclear licence. A new source
  needs a credit there, in the README and in the About sheet.
- Public portfolio repository: no personal data in code, docs or commits.
- Interface is German first, English second. Every string needs both.
  Latin (LA on the language button) changes only part names; game answers
  and tour headings also carry a `la` name (`tests/play.test.ts`).
- Rendering is on demand: after changing the scene set `dirty = true` in
  `Viewer`; do not add a permanent render loop without a switch.
- One `BatchedMesh` per model file; colours live in vertices. Per-part
  materials or meshes would multiply draw calls. Focus mode swaps the one
  shared material for a faint one and draws only the selection separately.
- A game or tour (`play` in `App.svelte`) may switch systems and focus mode;
  `stopPlay()` puts back what it found. Part ids in `content/play/` are
  checked against the catalogue by `tests/play.test.ts`.
- The female body is switched off: without `?frau` in the address
  (`FEMALE_BODY` in `src/lib/data/features.ts`) its catalogue is not loaded and
  the switch is not shown. Its browser tests open `/?frau`; keep them passing.
- Two bodies share one catalogue. Anything that lists, searches or picks
  parts must respect `inBody(part, body)`; `reveal()` in `App.svelte` maps a
  part of the other body to its twin or switches the body. Game and tours
  only use parts both bodies have (`tests/female.test.ts`).
- `HANDOVER.md` is read by a non-programmer: plain language, no terminal
  steps, a test that can be done on a tablet. Update it at the end of a phase
  and move the previous phase to `docs/phase-log.md`.

## Recipes

**Add or change a body system.** Three places must agree: the `SystemId`
union in `src/lib/data/catalogue.ts`, the entry in `src/lib/data/systems.ts`,
and the `rules` in `pipeline/config/systems.json`. Then rebuild the models and
update `SYSTEM_COUNT` in `tests/e2e/smoke.spec.ts`.

**Rebuild one model file.** `node pipeline/run-blender.mjs muscles`, then
`node pipeline/optimize.mjs muscles`: it rewrites that `.glb`, its entries in
`parts.json` and the review list, and keeps every other file's entries as they
are. Commit the changed files in `public/models/` and `content/review/`.
Blender versions tessellate curves differently and the glTF exporter of 4.2.5
fails on this source: re-exporting a file can change parts nobody touched
(vessels, nerves), so compare before committing and re-export only what changed.

**Drive the app from a test or script.** `window.bodyExplorer` exposes
`viewer`, `select`, `reveal`, `setSystem`, `setPartsVisible`, `openList`,
`setFocusMode`, `startPlay`, `setBody` (set in `src/App.svelte`). Browser tests need software WebGL; the flags are in
`playwright.config.ts`.

## Pipeline facts

- Source: Z-Anatomy, pinned commit and checksums in
  `pipeline/config/export.json`. The `.blend` embeds a script, so Blender is
  always started with `--disable-autoexec` (`run-blender.mjs` does this).
- Blender is found via the `BLENDER` environment variable, then the default
  install folder, then `PATH`.
- Source object names: `.l` / `.r` are body sides; `.j`, `.i`, `.t`, `.s`,
  `.g` are labels and group headings; `.o*` / `.e*` are muscle origins and
  insertions. Part ids are derived by `partId()` in `pipeline/lib/naming.mjs`
  (`Femur.l` → `femur-l`).
- Raw Blender exports live in `.cache/raw/` (not in git).
- The source has no ear cartilage mesh. `auricular-cartilage-l/-r` is built
  from the skin's outer-ear patches (earlobe left out, it has no cartilage),
  moved 1.5 mm inwards by the source's `inset` in `export.json` and merged in
  `systems.json`.
