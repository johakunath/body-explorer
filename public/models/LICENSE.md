# Licence of the 3D models

The files in this folder (`*.glb`, `parts.json`, `parts-female.json`) are
adapted from the Z-Anatomy atlas and, for `female.glb`, from the Human
Reference Atlas. They are licensed under the
[Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/).

## Attribution

- "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan"
  – https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- "Z-Anatomy – The libre 3D atlas of anatomy – CC BY-SA 4.0"
  – https://github.com/Z-Anatomy/Models-of-human-anatomy
  (source commit `44ccea2c004249e4c62f160c5d2eb88eb31d5f88`)

Z-Anatomy states that the following works were "used as reference/included and
adapted" in its atlas. What this folder contains of them:

- "Brain for Blender" (Brainder) by Anderson M. Winkler – CC BY-SA 3.0
  – https://brainder.org/research/brain-for-blender/
  **Included:** the cerebral cortex in `nerves.glb`, merged to lobes.
- "Cranial Nerves and Foramina" by University of Dundee, Centre for Anatomy and
  Human Identification (CAHID) – CC BY 4.0
  **Included:** the cranial nerves in `nerves.glb`.
- "White matter" from the University of Washington – licence not stated
  **Not included:** the white matter of the cerebrum and the lateral ventricles are left out.
- "Anatomy of the Inner Ear" by University of Dundee School of Medicine – CC BY-NC-SA 4.0
  **Not included:** cochlea, vestibule, semicircular canals and the other
  inner ear structures are left out.
- "Kidney" by Lissie Cowley – CC BY-NC 4.0
  The kidneys in `organs.glb` are irregular, asymmetric triangle meshes of the
  same kind as the other BodyParts3D organ scans, which indicates they come
  from BodyParts3D; this has not been confirmed against the original data.

`female.glb` (the pelvis, uterus, uterine tubes and ovaries of the female body)
is adapted from:

- "3D Reference Object Library" of the Human Reference Atlas, HuBMAP – CC BY 4.0
  – https://humanatlas.io/3d-reference-library
  3D models created by Kristen Browne from the Visible Human Female dataset of
  the U.S. National Library of Medicine. Files and versions used are listed
  with their checksums in [`pipeline/config/female.json`](../../pipeline/config/female.json).
  **Included:** pelvis v1.3; uterus, ovaries and fallopian tubes v1.2.
  **Not included:** the spongy bone inside the pelvic bones; the mammary gland
  and the skin, which do not fit the body used here.

Body Explorer is a non-commercial project.

## Changes made

The models were exported from Z-Anatomy's Blender file by the scripts in
[`pipeline/`](../../pipeline) of this repository:

- selected the skeleton, joints and ligaments, muscles, heart and blood vessels,
  brain, nerves and sense organs, the organs of the trunk, lymph nodes and the
  body surface;
- applied modifiers and converted curves to meshes;
- merged the gyri of the brain into lobes, the parts of the cerebellum,
  brainstem and small intestine into one part each, and the regions of the
  body surface into one skin;
- replaced the materials with a new colour palette stored in vertex colours;
- simplified the meshes and compressed them (meshopt);
- recorded names, Latin terms, body side and body system for each part in `parts.json`.

For `female.glb` the scripts took the parts named above, scaled them to 81 %
and placed them so that the female pelvis lies on the pelvis of the body used
here, merged the sub-parts of each organ and bone into one part, coloured,
simplified and compressed them like the other files.

Latin terms are taken from the Terminologia Anatomica (2nd edition) list
distributed with Z-Anatomy. The German names were compiled by hand for this project
(see [`content/names/curated.json`](../../content/names/curated.json)).
