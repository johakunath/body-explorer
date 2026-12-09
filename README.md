# Body Explorer

An interactive 3D atlas of the human body for families. Turn the body, switch body systems on and off, tap any bone or organ to see what it is. It runs in the browser, installs like an app and works offline.

**[Open the live demo](https://johakunath.github.io/body-explorer/)**

![Skeleton, organs and heart in the default view](docs/screenshots/overview.png)

| Find an organ | Dark mode | Phone |
| --- | --- | --- |
| ![Liver selected with the skeleton hidden](docs/screenshots/liver.png) | ![Default view in dark mode](docs/screenshots/overview-dark.png) | ![Phone layout with the part card as a bottom sheet](docs/screenshots/phone.png) |

## What it is for

- **Learning with children.** A parent steers, a child watches the body rather than the interface.
- **Looking things up.** "Where exactly is the spleen?" Tap it, or hide the ribs and look.

The interface is German first, English second, and deliberately quiet: the body fills the screen and a few controls float on top.

## Status

The project is built in phases. Phase 1 is done.

| Phase | Scope | State |
| --- | --- | --- |
| 1 Foundation | Model pipeline, skeleton, organs and heart, tap to select, layers, offline install | Done |
| 2 Atlas | Muscles, vessels, nerves; search; German names for every part | Next |
| 3 Content and voice | Short explanations at two depths (children, adults), read aloud | Planned |
| 4 Polish | Performance pass, accessibility, demo GIF | Planned |
| 5 Cells | Zoom down to blood cells, immune cells, bacteria and viruses | Later |

Today the app shows 418 parts in eight body systems. Part names are English and Latin for now.

## How it works

```
Z-Anatomy .blend ──► Blender (headless) ──► raw glTF ──► glTF-Transform ──► public/models/*.glb
   pinned commit      evaluate modifiers,                 bake colours,       + parts.json
                      bake transforms                     simplify, compress
```

- **Models.** The anatomy comes from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), an open atlas built on BodyParts3D. A scripted pipeline exports the parts from a pinned version of the source file, bakes a calm colour palette into the vertices, reduces about one million triangles to 470,000 and compresses the result to 4 MB.
- **Rendering.** [three.js](https://threejs.org/). Each model file is drawn as one `BatchedMesh`, so several hundred parts cost a handful of draw calls while every part can still be hidden or tapped on its own. Frames are only rendered when something changes, which keeps a tablet cool.
- **Interface.** [Svelte 5](https://svelte.dev/) and plain CSS. No UI framework.
- **Offline.** A service worker precaches the app and all models on the first visit.

### Layout

```
src/                 the app
  lib/viewer/        three.js scene, model loading, picking
  lib/ui/            Svelte components
  lib/data/          part catalogue types, body systems
pipeline/            model pipeline (Blender script, optimiser, configuration)
public/models/       shipped models and the part catalogue
tests/               unit tests and browser smoke tests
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

Z-Anatomy in turn credits further sources; the full list and a description of the changes made for this project are in [public/models/LICENSE.md](public/models/LICENSE.md). The adapted models in `public/models/` are licensed CC BY-SA 4.0.

Latin terms follow Terminologia Anatomica (2nd edition) as distributed with Z-Anatomy. Icons are [Tabler Icons](https://tabler.io/icons) (MIT).

The source code is licensed under the [MIT licence](LICENSE).

Body Explorer is for learning. It is not a medical device and does not replace medical advice.

## Built with AI

This project is written with [Claude Code](https://claude.com/claude-code): the model research, the Blender pipeline, the app and the tests. Direction, design choices and review of the medical content stay with a human. [HANDOVER.md](HANDOVER.md) records the state after each phase.
