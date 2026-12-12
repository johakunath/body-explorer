# Handover

Short status notes, updated at the end of every phase. Finished phases are in
[docs/phase-log.md](docs/phase-log.md); notes for AI tools are in
[AGENTS.md](AGENTS.md).

## Now (2026-12-12)

- Phases 1, 2 and 2b are done, merged and live at
  https://johakunath.github.io/body-explorer/ ; phase 2c is in review.
- Twelve systems, 2,436 parts, nine model files (17 MB, about 1.9 million
  triangles).
- Next: phase 3, content and voice (see the end of this page).

## Phase 2c – Isolate, links, tours and a game (2026-12-12)

**State:** built and tested; in review as a pull request on the branch
`ai-readiness`. Live once it is merged.

### What exists

- **Freistellen.** The card of a part has a new button "Freistellen": the rest
  of the body fades to a faint outline and the part shows in its own colours.
  It stays on for the next parts until it is switched off.
- **Links.** Every part has its own address, for example
  https://johakunath.github.io/body-explorer/#milz – it opens straight on the
  spleen. The share button in the card (next to the cross) sends the link or
  copies it.
- **Tours.** The new button at the bottom right (target icon) offers three
  tours: the path of food, of air and of blood. Each step shows one part with
  one or two sentences.
- **Suchspiel.** Same button: "Wo ist die Leber?" A wrong tap says what was
  tapped, "Zeig es mir" shows the answer. Bones are switched off while an
  organ is asked for, and come back when the game ends.
- Tapping a part is quicker with many systems on (roughly twice as fast in
  the slow cases on the PC; not measured on the tablet).
- Checks: type check, 28 unit tests, 22 browser tests. The browser tests now
  also run automatically on GitHub for every pull request.
- For AI tools: `AGENTS.md` is the short guide they read first.

### Content to review

- **`content/play/tours.json`**: 19 short texts in German and English.
- **`content/play/game.json`**: 16 questions ("Wo ist der Dünndarm?").
- The source has no rectum, so the food tour ends at the last stretch of the
  large intestine and mentions the rectum only in the text.

### Test on the tablet

1. Tap the liver, then "Freistellen". The body fades, the liver stays. Tap
   another organ: it takes over. Tap "Freistellen" again to switch it off.
2. Tap the share button in the card and send the link to yourself. Open it:
   the app should start on the same part.
3. Tap the target button at the bottom right, then "Der Weg des Essens". Go
   through with "Weiter" to the end and tap "Fertig".
4. Same button, "Suchspiel". Tap a wrong part once, then the right one. Try
   "Zeig es mir" in the next round. Close with the cross: the skeleton is back.

Worth reporting back: whether the faded body is too faint or too strong,
texts a child does not follow, questions that are too hard to tap.

## Backlog (asked for on 2026-12-09)

- **Moving organs.** Beating heart (atria and ventricles alternating) and
  breathing lungs: about half a session each, planned for phase 4. They need
  continuous rendering while they run, so they get a switch. A stomach or
  bowel that visibly squeezes needs the surface itself to deform and is a
  larger piece of work; not scheduled.
- **Skin** is the last button ("Haut"), off at the start, see-through and not
  tappable. Open question from the user's side: start with it on, or solid?

## Open from phase 2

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

### Next: phase 3 – Content and voice

1. Short texts at two depths (children, adults) for the main parts, kept in
   one place for review.
2. Read aloud in German and English.
3. Fade or isolate a part; more German names where the review asks for them.
