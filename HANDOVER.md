# Handover

Short status notes, newest phase first. Updated at the end of every phase.

## Phase 2b – Organ lists and zoom (2026-12-09)

**State:** built and tested; in review as a pull request on the branch
`organ-lists`. Live once it is merged.

### What exists

- Every system button has a small arrow that opens the list of its parts
  (the system is switched on if it was off). Left and right share one row.
  - Tap a name: the camera flies to the part; tap a pair again for the other side.
  - Tap the eye: that part is hidden or shown, the rest of the system stays.
  - The eye in the header hides or shows everything in the list, so "only the
    stomach" is: hide all, tap "Magen".
  - Hidden parts stay hidden while the system is switched off and on; finding
    a hidden part through the search shows it again.
- Mouse wheel and two-finger pinch now zoom towards the pointer or the spot
  between the fingers instead of the centre of the view. Moving the view
  without turning it: drag with two fingers, or with the right mouse button.
- Checks: type check, 21 unit tests, 17 browser tests.

### Test on the tablet

1. Tap the arrow next to "Verdauung". A list of 26 organs replaces the buttons.
2. Tap the eye next to "Leber": the liver disappears, the stomach behind it
   shows. Tap the eye again.
3. Tap the eye at the top of the list (everything goes), then tap "Magen".
4. Tap the arrow at the top left to get the buttons back.
5. Pinch with two fingers over a hand: the view should close in on the hand,
   not on the belly.

### Backlog (asked for on 2026-12-09)

- **Moving organs.** Beating heart (atria and ventricles alternating) and
  breathing lungs: about half a session each, planned for phase 4. They need
  continuous rendering while they run, so they get a switch. A stomach or
  bowel that visibly squeezes needs the surface itself to deform and is a
  larger piece of work; not scheduled.
- **Skin** is the last button ("Haut"), off at the start, see-through and not
  tappable. Open question from the user's side: start with it on, or solid?

## Phase 2 – Atlas (2026-12-09)

**State:** done and merged ([pull request 2](https://github.com/johakunath/body-explorer/pull/2)); live on GitHub Pages.

### What exists

- Twelve systems, 2,436 parts: skeleton, joints and ligaments, muscles, heart
  and all blood vessels, brain and nerves (with eye and ear parts), breathing,
  digestion, kidneys and bladder, reproduction, hormone glands, immune system
  (now with lymph nodes) and skin.
- Nine model files, 17 MB, about 1.9 million triangles. The body appears after
  the five files of the systems that start visible (8 MB); joints, muscles,
  nerves and skin are fetched when first switched on (the chip pulses while it
  loads). Everything is still cached for offline use in the background.
- Skin is a see-through outline: it shows where things are in the body and
  cannot be tapped.
- The brain is merged from about 150 gyri to lobes (frontal, parietal,
  temporal, occipital, limbic, insula), cerebellum, brainstem parts and the
  deep structures (thalamus, hippocampus, …).
- Search at the top left: German, English and Latin, tolerant of umlauts
  ("speiseroehre"). Choosing a result switches its system on and flies there.
- German names: 951 parts carry a hand-checked German name (all bones, all
  organs, the well-known muscles, vessels, nerves, ligaments and lymph nodes).
  The other parts show their Latin term in German. Wikidata was tried as a
  source and dropped: too many wrong labels (e.g. hip bone as "Dammbein").
- Checks: type check, 21 unit tests, 12 browser tests (search, loading on
  demand, failed download, offline).

### Content to review

- **`content/review/names.csv`** lists every name the app shows: system,
  English, Latin, German. It opens in Excel. Corrections go into
  `content/names/curated.json` (one line per name); `npm run models:optimize`
  then rebuilds the catalogue and the review list.
- Names worth a second look because I chose between several common ones:
  "Kopfwender" (Sternocleidomastoideus), "Beinerv" (N. accessorius),
  "Augenabziehnerv" (N. abducens), "Rosenvene" (V. saphena),
  "Eingeweidearterie" (A. mesenterica), "Plattsehnenmuskel" /
  "Halbsehnenmuskel", "Lachmuskel" (Risorius), "Hoffa-Fettkörper",
  "Leerdarm und Krummdarm" for the merged small intestine.

### Test on the tablet

https://johakunath.github.io/body-explorer/ (if the old version still shows,
close the app once and open it again).

1. The body appears with blood vessels. Count twelve chips on the left; they
   should all fit without scrolling.
2. Tap "Muskeln". The chip pulses briefly, then the muscles appear. Turn the
   body: is it still smooth with muscles on?
3. Tap "Haut" as well, then switch both off again.
4. Tap the search field and type "milz". Tap the result: the camera flies to
   the spleen and the card says "Milz".
5. Search "kreuzband": "Gelenke und Bänder" switches itself on and the knee
   comes into view.
6. Switch on "Gehirn und Nerven", switch "Skelett" off and tap the brain.
7. Flight mode on, close and reopen the app, switch on a system you have not
   opened before. It should still load.

Worth reporting back: stutter with several big systems on at once, whether the
vessels make the start view too busy, any name that reads wrong.

### Known gaps

- About 1,500 parts have no German name and show Latin (segmental bronchi,
  small vessels and nerves, deep muscles, most ligaments and lymph nodes);
  16 small arteries and joint capsules have only an English name.
- Left out for licence reasons: the white matter of the cerebrum and the
  lateral ventricles (source licence not stated) and the inner ear
  (non-commercial licence). Kidney provenance is still only checked by shape.
- Left out for clarity: cornea (it would hide the iris), meninges, the fine
  spinal cord tracts and nuclei, body hair.
- The source has no rectum, caecum or anal canal as separate objects and no
  ileum; "Jejunum" is shown as "Leerdarm und Krummdarm".
- No explanatory texts or read-aloud yet (phase 3). The model is male only.
- Hiding was all-or-nothing per system (single parts can be hidden since
  phase 2b; fading is still not built).
- Not yet tried on the real tablet with all systems on (about 1.9 million
  triangles).

### Decisions and findings

- **Vessels start visible.** The full tree reads calmly at the start size and
  makes "Herz und Gefäße" one switch. Easy to change in `src/lib/data/systems.ts`.
- **One file per big system, loaded on demand**, so the start stays fast as the
  atlas grows.
- **German names are curated, not harvested.** Only names in
  `content/names/curated.json` are shown as German.
- **Upstream licences:** brain cortex from "Brain for Blender" (CC BY-SA 3.0)
  and cranial nerves from Dundee CAHID (CC BY 4.0) are included and credited in
  the app, the README and `public/models/LICENSE.md`.

### Next: phase 3 – Content and voice

1. Short texts at two depths (children, adults) for the main parts, kept in
   one place for review.
2. Read aloud in German and English.
3. Fade or isolate a part; more German names where the review asks for them.

## Phase 1 – Foundation (2026-12-09)

**State:** done and merged ([pull request 1](https://github.com/johakunath/body-explorer/pull/1)); live on GitHub Pages.

### What exists

- Model pipeline: pinned Z-Anatomy source → headless Blender export → colours,
  simplification and compression → `public/models/` (3 files, 4 MB, 418 parts,
  about 470,000 triangles).
- App in layout A (floating controls): full-screen 3D body, system chips on the
  left, part card on the right, view reset / language / about at the bottom right.
- Tap a part to select it; "Im Körper zeigen" flies the camera to it; the
  selection stays visible through other parts.
- Eight systems can be switched: skeleton, heart and vessels, breathing,
  digestion, kidneys and bladder, reproduction, hormone glands, immune system.
- German and English interface, light and dark mode, phone layout.
- Installable and offline after the first visit.
- Checks: type check, 6 unit tests, 6 browser smoke tests (including offline and
  retry after a failed download).

### Test on the tablet

The app is at https://johakunath.github.io/body-explorer/

1. Open the link in Chrome on the Galaxy Tab S9. The body should appear within
   a few seconds.
2. Turn it with one finger, zoom with two. It should feel smooth.
3. Tap the skull, then switch "Skelett" off and tap the liver. A card with the
   name appears each time. Tap "Im Körper zeigen".
4. Chrome menu (⋮) → "App installieren" / "Zum Startbildschirm hinzufügen".
5. Switch on flight mode, open the installed app. It should still load.

Worth reporting back: anything that stutters, anything too small to hit with a
finger, colours that look wrong.

### Known gaps

- German names and search were missing (done in phase 2).
- No explanatory texts or read-aloud yet (phase 3).
- Only the great vessels were included (the rest came in phase 2).
- The model is male only.
- Small intestine: the source has no separate ileum; the whole coil below the
  duodenum is one object named "Jejunum". Needs a correct label before content
  is written.

### Decisions and findings

- **Model source:** Z-Anatomy at commit `44ccea2`, CC BY-SA 4.0. Open3DModel was
  not reachable; HuBMAP reference organs (CC BY 4.0) remain the option for
  female anatomy later.
- **Non-commercial upstream sources:** Z-Anatomy's README lists an inner-ear
  model (CC BY-NC-SA) and a kidney (CC BY-NC) among works "used as
  reference/included". The inner ear is not exported. The kidneys in the file
  are irregular, asymmetric triangle scans like the other BodyParts3D organs,
  so they very likely come from BodyParts3D; not yet confirmed against the
  original BodyParts3D data. All upstream credits are in
  `public/models/LICENSE.md`.
- **Liver segments, pleura, omentum and mesentery** are excluded for now: they
  overlap or hide the organs a first-time viewer wants to see.
- **Rendering:** one `BatchedMesh` per model file; colours in vertices; render
  on demand.
- **Stack:** three.js, Svelte 5, Vite, vite-plugin-pwa; glTF-Transform and
  meshoptimizer in the pipeline.

### Next: phase 2 – Atlas

1. German names for all parts; search in German and English.
2. Muscles, full vessels, nerves and brain, lymph nodes, skin outline.
3. Fade or isolate instead of only hiding; faster picking if needed.
4. Confirm kidney provenance against BodyParts3D.

## Working notes for future sessions

- Blender is not on PATH; `pipeline/run-blender.mjs` finds it in the default
  install folder or via the `BLENDER` environment variable.
- The source `.blend` embeds a script. Always open it with `--disable-autoexec`
  (the pipeline does).
- Object naming in the source: `.l` / `.r` are body sides; `.j`, `.i`, `.t`,
  `.s`, `.g` are labels and group headings; `.o*` / `.e*` are muscle origins
  and insertions.
- `window.bodyExplorer` exposes the viewer plus `select`, `reveal`,
  `setSystem`, `setPartsVisible` and `openList` for screenshots and tests.
- Rebuild one model file: `node pipeline/run-blender.mjs muscles`, then
  `node pipeline/optimize.mjs` (always run the optimiser without arguments at
  the end, so `parts.json` and the review list are rewritten).
- Raw Blender exports live in `.cache/raw/` (not in git).
