# Licence of the 3D models

The files in this folder (`*.glb`, `parts.json`) are adapted from the Z-Anatomy
atlas and are licensed under the
[Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/).

## Attribution

- "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan"
  – https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- "Z-Anatomy – The libre 3D atlas of anatomy – CC BY-SA 4.0"
  – https://github.com/Z-Anatomy/Models-of-human-anatomy
  (source commit `44ccea2c004249e4c62f160c5d2eb88eb31d5f88`)

Z-Anatomy states that the following works were "used as reference/included and
adapted" in its atlas:

- "Brainder" and "White matter" from the University of Washington
- "Cranial Nerves and Foramina" by University of Dundee, CAHID – CC BY 4.0
- "Anatomy of the Inner Ear" by University of Dundee School of Medicine – CC BY-NC-SA 4.0
- "Kidney" by Lissie Cowley – CC BY-NC 4.0

None of the brain, cranial nerve or inner ear structures are part of the files
in this folder. The kidneys in `organs.glb` are irregular, asymmetric
triangle meshes of the same kind as the other BodyParts3D organ scans, which
indicates they come from BodyParts3D; this has not been confirmed against the
original data. Body Explorer is a non-commercial project.

## Changes made

The models were exported from Z-Anatomy's Blender file by the scripts in
[`pipeline/`](../../pipeline) of this repository:

- selected the skeleton, the organs of the trunk, the heart and the great vessels;
- applied modifiers and converted curves to meshes;
- replaced the materials with a new colour palette stored in vertex colours;
- simplified the meshes and compressed them (meshopt);
- recorded names, Latin terms, body side and body system for each part in `parts.json`.

Latin terms are taken from the Terminologia Anatomica (2nd edition) list
distributed with Z-Anatomy.
