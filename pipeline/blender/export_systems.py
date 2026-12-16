"""Export anatomy from the Z-Anatomy Blender file to raw glTF, one file per config entry.

Run headless, with the source file's embedded scripts disabled:

    blender -b --factory-startup --disable-autoexec Startup.blend \
        --python pipeline/blender/export_systems.py -- <export.json> <out_dir> [file_id ...]

For every selected object the modifier stack is evaluated, the world transform is
baked into the vertices (mirrored right-hand parts get their winding fixed) and
the object is written under its original name. A sidecar JSON records where each
part sat in the source hierarchy, so later steps can assign systems and labels.
"""

import json
import os
import re
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
cfg_path, out_dir = argv[0], argv[1]
only = set(argv[2:])

with open(cfg_path, encoding="utf-8") as fh:
    cfg = json.load(fh)

LABEL = re.compile(cfg["labelSuffix"])
JUNK = re.compile(cfg["junkName"])
os.makedirs(out_dir, exist_ok=True)

scene = bpy.context.scene
view_layer = bpy.context.view_layer


def numbered(name):
    return name[:1].isdigit()


def parent_chain(obj):
    chain = []
    p = obj.parent
    while p is not None:
        chain.append(p.name)
        p = p.parent
    return chain


def pick(source):
    """Objects of one config source: a top collection narrowed by type, name and place in the hierarchy."""
    coll = bpy.data.collections[source["collection"]]
    include = re.compile(source["include"], re.I) if source.get("include") else None
    exclude = re.compile(source["exclude"], re.I) if source.get("exclude") else None
    chain_exclude = re.compile(source["chainExclude"], re.I) if source.get("chainExclude") else None
    within = set(bpy.data.collections[source["within"]].all_objects) if source.get("within") else None
    picked = []
    for obj in coll.all_objects:
        if obj.type not in source["types"]:
            continue
        if LABEL.search(obj.name) or JUNK.search(obj.name):
            continue
        if within is not None and obj not in within:
            continue
        base = re.sub(r"\.[lr]$", "", obj.name).strip()
        if include and not include.search(base):
            continue
        if exclude and exclude.search(base):
            continue
        if chain_exclude and any(chain_exclude.search(name) for name in parent_chain(obj)):
            continue
        picked.append(obj)
    return picked


def pick_file(file_cfg):
    """All objects of one output file, minus those that already belong to the files it lists in "excludeFiles".

    Also returns, by object name, how far a source with "inset" moves its surfaces inwards.
    """
    taken = set()
    for other_id in file_cfg.get("excludeFiles", []):
        other = next(f for f in cfg["files"] if f["id"] == other_id)
        for source in other["sources"]:
            taken.update(obj.name for obj in pick(source))
    objs = []
    insets = {}
    seen = set(taken)
    for source in file_cfg["sources"]:
        for obj in pick(source):
            if obj.name not in seen:
                seen.add(obj.name)
                objs.append(obj)
                if source.get("inset"):
                    insets[obj.name] = source["inset"]
    return objs, insets


def reveal(layer_coll):
    layer_coll.exclude = False
    layer_coll.hide_viewport = False
    layer_coll.collection.hide_viewport = False


def prepare(obj, file_cfg):
    """Make the object evaluable and cap its generated detail."""
    obj.hide_viewport = False
    try:
        obj.hide_set(False)
    except RuntimeError:
        pass
    curve = {**cfg["curve"], **file_cfg.get("curve", {})}
    skip = set(file_cfg.get("skipModifiers", []))
    if obj.type == "CURVE":
        obj.data.bevel_resolution = min(obj.data.bevel_resolution, curve["bevelResolution"])
        obj.data.resolution_u = min(obj.data.resolution_u, curve["resolutionU"])
    elif obj.type == "MESH":
        base = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        for mod in obj.modifiers:
            if mod.type in skip:
                mod.show_viewport = False
            elif mod.type == "SUBSURF":
                levels = mod.levels
                while levels > 0 and base * (4 ** levels) > cfg["subsurfTriCap"]:
                    levels -= 1
                mod.levels = levels


for file_cfg in cfg["files"]:
    if only and file_cfg["id"] not in only:
        continue

    for lc in view_layer.layer_collection.children:
        if any(lc.name == s["collection"] for s in file_cfg["sources"]):
            reveal(lc)

    objs, insets = pick_file(file_cfg)

    for obj in objs:
        prepare(obj, file_cfg)
    view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    depsgraph.update()

    export_coll = bpy.data.collections.new("EXPORT_" + file_cfg["id"])
    scene.collection.children.link(export_coll)

    meta = []
    created = []
    for obj in objs:
        evaluated = obj.evaluated_get(depsgraph)
        try:
            mesh = bpy.data.meshes.new_from_object(evaluated, depsgraph=depsgraph)
        except RuntimeError:
            continue
        if mesh is None or len(mesh.polygons) == 0:
            if mesh is not None:
                bpy.data.meshes.remove(mesh)
            continue
        world = obj.matrix_world.copy()
        mesh.transform(world)
        if world.determinant() < 0:
            mesh.flip_normals()
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.update()
        inset = insets.get(obj.name)
        if inset:
            # Surfaces taken from the skin (the ear) sit just under it, so the two never overlap.
            for vertex in mesh.vertices:
                vertex.co -= vertex.normal * inset
            mesh.update()

        name = obj.name
        obj.name = name + ".__src"
        new_obj = bpy.data.objects.new(name, mesh)
        export_coll.objects.link(new_obj)
        created.append((new_obj, obj, name))

        meta.append({
            "name": name,
            "kind": obj.type,
            "collections": sorted(c.name for c in obj.users_collection if not numbered(c.name)),
            "chain": [re.sub(r"\.__src$", "", n) for n in parent_chain(obj)],
            "materials": [s.material.name for s in obj.material_slots if s.material],
            "triangles": sum(len(p.vertices) - 2 for p in mesh.polygons),
        })

    bpy.ops.object.select_all(action="DESELECT")
    for new_obj, _, _ in created:
        new_obj.select_set(True)
    if created:
        view_layer.objects.active = created[0][0]

    path = os.path.join(out_dir, file_cfg["id"] + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_yup=True,
        export_normals=True,
        export_texcoords=False,
        export_materials="EXPORT",
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
    )

    with open(os.path.join(out_dir, file_cfg["id"] + ".meta.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=1)

    total = sum(m["triangles"] for m in meta)
    print(f"EXPORTED {file_cfg['id']}: {len(meta)} parts, {total} triangles -> {path}")

    for new_obj, src, name in created:
        mesh = new_obj.data
        bpy.data.objects.remove(new_obj)
        bpy.data.meshes.remove(mesh)
        src.name = name
    scene.collection.children.unlink(export_coll)
    bpy.data.collections.remove(export_coll)

print("EXPORT_DONE")
