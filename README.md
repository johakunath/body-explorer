# Body Explorer

An interactive 3D atlas of the human body for families. Turn the body, switch body systems on and off, tap any bone, muscle or organ to see what it is, or search for it by name. Every system opens into a list of its parts, which can be hidden one by one. A switch shows the body of a man or of a woman. A part can be isolated so the rest of the body fades, short tours follow food, air and blood through the body, and a "find it" game asks where the organs and bones are. It runs in the browser, installs like an app and works offline.

**[Open the live demo](https://johakunath.github.io/body-explorer/)**

![Skeleton, organs, heart and blood vessels in the default view](docs/screenshots/overview.png)

| Search | Organs one by one | Muscles | Brain and nerves |
| --- | --- | --- | --- |
| ![Search results for "nier": kidney, renal pelvis, renal vessels](docs/screenshots/search.png) | ![List of the digestive organs with the liver hidden and the stomach selected](docs/screenshots/organ-list.png) | ![Muscle layer switched on](docs/screenshots/muscles.png) | ![Left frontal lobe selected](docs/screenshots/brain.png) |

| Find an organ | Skin outline | Dark mode | Phone |
| --- | --- | --- | --- |
| ![Liver selected with the skeleton hidden](docs/screenshots/liver.png) | ![Translucent skin over skeleton and organs](docs/screenshots/skin.png) | ![Default view in dark mode](docs/screenshots/overview-dark.png) | ![Phone layout with the part card as a bottom sheet](docs/screenshots/phone.png) |

| Isolate a part | Tours | Find it | Female body |
| --- | --- | --- | --- |
| ![Spleen in its own colours, the rest of the body faded](docs/screenshots/focus.png) | ![Tour "The path of food" at the small intestine](docs/screenshots/tour.png) | ![The game asks where an organ is](docs/screenshots/game.png) | ![Female pelvis with uterus, uterine tubes and ovaries; the uterus is selected](docs/screenshots/female.png) |

## What it is for

- **Learning with children.** A parent steers, a child watches the body rather than the interface.
- **Looking things up.** "Where exactly is the spleen?" Type "Milz" and the camera flies to it.
- **Sharing a view.** Every part has its own link: [`…/body-explorer/#milz`](https://johakunath.github.io/body-explorer/#milz) opens straight on the spleen.

The interface is German first, English second, and deliberately quiet: the body fills the screen and a few controls float on top.

## Status

The project is built in phases. Phases 1 and 2 are done, phase 3 has started.

| Phase | Scope | State |
| --- | --- | --- |
| 1 Foundation | Model pipeline, skeleton, organs and heart, tap to select, layers, offline install | Done |
| 2 Atlas | Muscles, joints, all blood vessels, brain and nerves, lymph nodes, skin; search; German names; a list of parts per system; isolate a part, links to parts, tours and a "find it" game; the female body | Done |
| 3 Content | Short explanations at two depths (children, adults) | Started: 52 parts |
| 4 Polish | Performance pass, accessibility, demo GIF, a beating heart and breathing lungs | Planned |
| 5 Cells | Zoom down to blood cells, immune cells, bacteria and viruses | Later |

Today the app shows 2,436 parts in twelve body systems. For the woman it swaps the pelvis and the reproductive organs (uterus, uterine tubes, ovaries); vagina, breast and female skin are not modelled yet, because no openly licensed model was found that fits this body. Every part has its English name and, with a handful of exceptions, its Latin term. The parts a family is likely to look for (about 950 of them, counting left and right) also have a hand-checked German name; the rest are shown under their Latin term, as German anatomy books do.

## How it works

```
Z-Anatomy .blend ──► Blender (headless) ──► raw glTF ──► glTF-Transform ──► public/models/*.glb
   pinned commit      evaluate modifiers,                 bake colours,       + parts.json
                      bake transforms                     simplify, compress
```

- **Female body.** The parts that differ come from the [Human Reference Atlas](https://humanatlas.io/3d-reference-library) as glTF. A second, Blender-free pipeline step scales them and places them on the skeleton with a closest-point fit of the pelvic bones, so the hip sockets meet the thigh bones. Both bodies share one catalogue; a part can belong to one body only and can name its twin in the other.
- **Models.** The anatomy comes from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), an open atlas built on BodyParts3D. A scripted pipeline exports the parts from a pinned version of the source file, bakes a calm colour palette into the vertices, reduces 4.7 million triangles to 1.9 million and compresses the result to 17 MB in nine files. Only the systems visible at the start (8 MB) are downloaded before the body appears; the others follow when they are first switched on.
- **Rendering.** [three.js](https://threejs.org/). Each model file is drawn as one `BatchedMesh`, so several hundred parts cost a handful of draw calls while every part can still be hidden or tapped on its own. Frames are only rendered when something changes, which keeps a tablet cool.
- **Interface.** [Svelte 5](https://svelte.dev/) and plain CSS. No UI framework.
- **Names and search.** Latin terms come from Terminologia Anatomica. German names are kept in one hand-checked list, [`content/names/curated.json`](content/names/curated.json); the pipeline writes every name the app shows to [`content/review/names.csv`](content/review/names.csv) for review. Search covers German, English and Latin, ignores accents and accepts "ae" for "ä".
- **Offline.** A service worker precaches the app and all models on the first visit.

### Layout

```
src/                 the app
  lib/viewer/        three.js scene, model loading, picking
  lib/ui/            Svelte components
  lib/data/          part catalogue types, body systems, names
  lib/search.ts      name search
content/names/       hand-checked German names
content/play/        texts of the tours and the "find it" game
content/review/      generated lists for reviewing the content
pipeline/            model pipeline (Blender script, optimiser, configuration)
public/models/       shipped models and the part catalogue
tests/               unit tests and browser smoke tests
AGENTS.md            map and rules for AI coding tools
HANDOVER.md          current status and backlog
```

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Checks:

```bash
npm run check        # types
npm test             # unit tests
npm run build
npm run test:e2e     # browser smoke tests against the build
```

### Rebuild the models

The shipped models are committed, so this is only needed when the pipeline or its configuration changes. It requires [Blender](https://www.blender.org/) 4.2 or newer.

```bash
npm run models
```

This downloads the pinned Z-Anatomy source (about 90 MB, checksum-verified), runs Blender headless with the source file's embedded scripts disabled, and writes `public/models/`. What gets exported, how it is coloured and which body system each part belongs to is configured in `pipeline/config/`.

## Credits and licences

The 3D models are adapted from:

- **Z-Anatomy** – The libre 3D atlas of anatomy – [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **BodyParts3D** – © The Database Center for Life Science – [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/)

The full list of upstream sources, what was left out for licence reasons, and a description of the changes made for this project are in [public/models/LICENSE.md](public/models/LICENSE.md). The adapted models in `public/models/` are licensed CC BY-SA 4.0.

The parts that differ in the female body (pelvis, uterus, uterine tubes, ovaries) are adapted from:

- **Human Reference Atlas, 3D Reference Object Library** (HuBMAP) – 3D models by Kristen Browne from the Visible Human Female of the U.S. National Library of Medicine – [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) – [humanatlas.io](https://humanatlas.io/3d-reference-library)

Through Z-Anatomy the models also include:

- **Brain for Blender** by Anderson M. Winkler ([brainder.org](https://brainder.org/research/brain-for-blender/)) – [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) – the cerebral cortex
- **Cranial Nerves and Foramina** by the Centre for Anatomy and Human Identification, University of Dundee – [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) – the cranial nerves

Latin terms follow Terminologia Anatomica (2nd edition) as distributed with Z-Anatomy. The German names were compiled by hand for this project. Icons are [Tabler Icons](https://tabler.io/icons) (MIT).

The source code is licensed under the [MIT licence](LICENSE).

Body Explorer is for learning. It is not a medical device and does not replace medical advice.

## Built with AI

This project is written with [Claude Code](https://claude.com/claude-code): the model research, the Blender pipeline, the app and the tests. Direction, design choices and review of the medical content stay with a human. [HANDOVER.md](HANDOVER.md) records the state after each phase, and [AGENTS.md](AGENTS.md) is the short guide every AI tool reads first.
