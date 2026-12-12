# Handover

Short status notes, updated at the end of every phase. Finished phases are in
[docs/phase-log.md](docs/phase-log.md); notes for AI tools are in
[AGENTS.md](AGENTS.md).

## Now (2026-12-12)

- Phases 1, 2 and 2b are done, merged and live at
  https://johakunath.github.io/body-explorer/
- Twelve systems, 2,436 parts, nine model files (17 MB, about 1.9 million
  triangles).
- Next: phase 3, content and voice (see the end of this page).

## Phase 2b – Organ lists and zoom (2026-12-09)

**State:** done and merged ([pull request 3](https://github.com/johakunath/body-explorer/pull/3)); live on GitHub Pages.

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
