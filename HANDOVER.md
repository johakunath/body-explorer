# Handover

Short status notes, updated at the end of every phase. Finished phases are in
[docs/phase-log.md](docs/phase-log.md); notes for AI tools are in
[AGENTS.md](AGENTS.md).

## Now (2026-12-15)

- Phases 1, 2, 2b, 2c and 2d (the female body) are done and merged; the app
  is at https://johakunath.github.io/body-explorer/
- Phase 3, short texts, has its first batch merged; the texts themselves
  still wait for a review.
- Twelve systems, 2,436 parts, ten model files (17 MB, about 1.9 million
  triangles).
- **The female body is switched off (2026-12-15).** A male body with a
  swapped pelvis and organs was not good enough. The switch "Mann / Frau" is
  gone, and its parts can no longer be found by search or link. Nothing was
  deleted: adding `?frau` to the address shows it again, for example
  https://johakunath.github.io/body-explorer/?frau – that is where work on it
  can continue. What was built is described in
  [docs/phase-log.md](docs/phase-log.md), phase 2d.

## Phase 3 – Short texts (2026-12-14)

**State:** first batch done and merged ([pull request 6](https://github.com/johakunath/body-explorer/pull/6)); the texts still wait for a review by a person.

### What exists

- **Short texts on the card.** 52 parts (everything the tours and the game
  use) now show two or three sentences for children under their name.
- **"Mehr wissen".** A button under the text unfolds a longer text for
  adults; "Weniger" folds it away. The choice stays for the next parts.
- Left and right parts, the four heart chambers aside, share one text
  (both lungs, both kidneys and so on): 30 texts in all, each in German and
  English at two depths.
- Parts without a text look as before.

### Content to review

- **All 30 texts** are in `content/texts/parts.json`, one block per part with
  "kids" and "adults", each in "de" and "en". They were written by the AI
  and are not yet checked by a person. Numbers worth a second look: weights
  and lengths (liver 1.5 kg, colon 1.5 m, duodenum 25 to 30 cm, oesophagus
  25 cm, trachea 10 to 12 cm), amounts (kidneys 180 litres filtered and 1.5
  litres of urine a day, bladder about half a litre).
- Easiest way to read them: open each part in the app and tap "Mehr wissen".

### Test on the tablet

1. Type "Leber" in the search and pick it. The card shows a short text.
2. Tap "Mehr wissen": a longer, greyer text appears below. Is it readable,
   and does the card still leave enough of the body visible?
3. Tap the stomach in the body: the long text is still open there.
4. Tap "Weniger", then tap a small bone of the hand: no text, no button.
5. Switch to "EN" at the bottom right: the texts are English.

Worth reporting back: whether the two depths are the right length, and which
parts should get a text next.

### Next

- More texts, in batches by system, once the first 30 are reviewed.
- Card layout decided on 2026-12-14: short text with "Mehr wissen".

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
- Only 52 parts have an explanatory text (phase 3).
- Hiding was all-or-nothing per system (single parts can be hidden since
  phase 2b; fading is still not built).
- Not yet tried on the real tablet with all systems on (about 1.9 million
  triangles).
