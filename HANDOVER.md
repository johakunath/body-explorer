# Handover

Short status notes, newest phase first. Updated at the end of every phase.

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

- Part names are English and Latin. German names for every part come in
  phase 2 (Wikidata by TA2 id, then review).
- No search yet (phase 2).
- No explanatory texts or read-aloud yet (phase 3).
- Only the great vessels are included; the full vessel tree, muscles, nerves,
  lymph nodes and skin come in phase 2.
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
- `window.bodyExplorer` exposes the viewer for screenshots and tests.
