# Handover

Short status notes, updated at the end of every phase. Finished phases are in
[docs/phase-log.md](docs/phase-log.md); notes for AI tools are in
[AGENTS.md](AGENTS.md).

## Now (2026-12-12)

- Phases 1, 2, 2b and 2c are done, merged and live at
  https://johakunath.github.io/body-explorer/
- Phase 2d, the female body, is built and waits for review.
- Twelve systems, 2,436 parts for the man and 11 more for the woman, ten model
  files (17 MB, about 1.9 million triangles).
- Next: phase 3, short texts for the main parts (see the end of this page).

## Phase 2d – The female body (2026-12-14)

**State:** built, in review as a pull request; not live yet.

### What exists

- **Mann / Frau.** A switch under the search field shows the body of a man or
  of a woman. The choice is remembered for the next visit.
- **What changes for the woman.** The pelvis is the wider female pelvis, and
  under "Fortpflanzung" there are uterus (Gebärmutter), cervix
  (Gebärmutterhals), both uterine tubes (Eileiter) and both ovaries
  (Eierstöcke). Prostate, testes, penis and their vessels are gone.
  Everything else is the same body as before.
- **Search and links.** Typing "Gebärmutter" while the man is on screen
  switches to the woman and flies to the uterus. A link such as
  https://johakunath.github.io/body-explorer/#eierstock does the same.
- **Where the parts come from.** The Human Reference Atlas (HuBMAP), free to
  use with a credit (CC BY 4.0). They were modelled from a woman aged 59,
  made 19 % smaller and fitted onto our skeleton so that the hip sockets sit
  on the thigh bones. The About sheet says this.
- Checks: type check, 36 unit tests, 27 browser tests.

### Known gaps of the female body

- **No vagina and no vulva.** The source ends at the junction of cervix and
  vagina (shown as "Übergang vom Gebärmutterhals zur Scheide"). No free model
  was found.
- **No breast.** The source has one, but it comes from a different body shape
  and does not sit correctly on our chest.
- **No skin.** The skin outline is the man's, so the "Haut" button is hidden
  for the woman. The urethra is also missing, because ours is the long male one.
- **Ligaments and muscles around the pelvis** are still the man's. They can
  stand off the female bones by a few millimetres; not checked one by one.
- **No child version.** The only child models found may not be passed on in
  an app (licence), so this was dropped.
- The switch sits under the search field for now; two other places were
  sketched (in the bar at the bottom right, or at the bottom centre). Open for
  the user's choice. The README pictures are redone once that is settled.

### Content to review

- Five new German names in `content/names/curated.json`: Gebärmutter,
  Gebärmutterhals, Eierstock, Eileiter, "Übergang vom Gebärmutterhals zur
  Scheide".
- The text "Der Körper der Frau" in the About sheet (button "i").

### Test on the tablet

1. Tap "Frau" under the search field. The pelvis changes shape, and the male
   organs disappear.
2. Tap the arrow next to "Fortpflanzung": the list shows uterus, tubes and
   ovaries. Tap "Gebärmutter": the camera flies to it.
3. Switch "Herz und Gefäße" and "Verdauung" off and look at the pelvis from
   the front and from the side: do thigh bones and spine sit well in it?
4. Tap "Mann", then type "Eierstock" in the search and pick it: the app
   switches back to the woman.
5. Close the app and open it again: it should still show the woman.

Worth reporting back: whether the pelvis looks right, whether uterus and
ovaries look too small, and where the switch should sit.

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
- No explanatory texts yet (phase 3).
- Hiding was all-or-nothing per system (single parts can be hidden since
  phase 2b; fading is still not built).
- Not yet tried on the real tablet with all systems on (about 1.9 million
  triangles).

### Next: phase 3 – Content

1. Short texts at two depths (children, adults) for the main parts, kept in
   one place for review. Start with the roughly 30 parts of the tours and the
   game.
2. Read aloud and more German names were dropped for now (2026-12-12).
