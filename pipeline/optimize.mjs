/**
 * Turn the raw Blender exports in .cache/raw into the files the app ships:
 *
 *   public/models/<file>.glb   colours baked into vertices, simplified, meshopt-compressed
 *   public/models/parts.json   catalogue of every part (id, names, side, system, position)
 *   content/review/names.csv   every part name with its source, for proofreading
 *
 * Usage: node pipeline/optimize.mjs [file_id ...]   (no ids = all files)
 *
 * A run over some files keeps the catalogue entries of all other files as
 * they are in parts.json.
 */
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, getBounds, joinPrimitives, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { colorFor, displayName, hexToLinear, parseTa2, partId, sideOf } from './lib/naming.mjs';
import { createNameResolver } from './lib/names.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawDir = path.join(root, '.cache', 'raw');
const outDir = path.join(root, 'public', 'models');

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const exportCfg = await readJson(path.join(root, 'pipeline/config/export.json'));
const systemsCfg = await readJson(path.join(root, 'pipeline/config/systems.json'));
const palette = await readJson(path.join(root, 'pipeline/config/palette.json'));
const resolveName = createNameResolver({
  ta2: parseTa2(await readFile(path.join(root, '.cache/z-anatomy/TA2.csv'), 'utf8')),
  curated: await readJson(path.join(root, 'content/names/curated.json')),
});
const only = new Set(process.argv.slice(2));

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

function systemFor(fileId, meta) {
  for (const rule of systemsCfg.rules) {
    if (rule.file && rule.file !== fileId) continue;
    if (rule.chain && !meta.chain.includes(rule.chain)) continue;
    return rule.system;
  }
  throw new Error(`No system rule matches "${meta.name}" in ${fileId}`);
}

function triangles(mesh) {
  let n = 0;
  for (const prim of mesh.listPrimitives()) {
    const indices = prim.getIndices();
    n += (indices ? indices.getCount() : prim.getAttribute('POSITION').getCount()) / 3;
  }
  return n;
}

/** The merge rule a part falls under, if any: several source objects that the app shows as one part. */
function mergeRuleFor(fileId, meta) {
  const name = displayName(meta.name);
  return (
    systemsCfg.merge.find(
      (rule) =>
        rule.file === fileId &&
        (!rule.chain || meta.chain.includes(rule.chain)) &&
        (!rule.name || new RegExp(rule.name, 'i').test(name)) &&
        (!rule.not || !new RegExp(rule.not, 'i').test(name)),
    ) ?? null
  );
}

/** Collapse all primitives of a mesh into one. */
function joinMesh(mesh) {
  const prims = mesh.listPrimitives();
  if (prims.length < 2) return;
  const joined = joinPrimitives(prims);
  for (const prim of prims) {
    mesh.removePrimitive(prim);
    prim.dispose();
  }
  mesh.addPrimitive(joined);
}

const round = (v, digits = 4) => Number(v.toFixed(digits));

await mkdir(outDir, { recursive: true });
const catalogue = [];
const files = [];
const usedIds = new Set();
const previous = only.size ? await readJson(path.join(outDir, 'parts.json')) : null;
const keptParts = previous ? previous.parts.filter((part) => !only.has(part.file)) : [];
const keptFiles = previous ? previous.files.filter((file) => !only.has(file.id)) : [];
for (const part of keptParts) usedIds.add(part.id);

for (const fileCfg of exportCfg.files) {
  const id = fileCfg.id;
  if (only.size && !only.has(id)) continue;
  const doc = await io.read(path.join(rawDir, `${id}.glb`));
  const metaByName = new Map((await readJson(path.join(rawDir, `${id}.meta.json`))).map((m) => [m.name, m]));
  const docRoot = doc.getRoot();

  // One neutral material for everything; the look comes from vertex colours.
  const material = doc.createMaterial('anatomy').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.6).setMetallicFactor(0);

  const entries = [];
  const merged = new Map();
  for (const node of docRoot.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const meta = metaByName.get(node.getName());
    if (!meta) throw new Error(`No metadata for node "${node.getName()}" in ${id}`);

    for (const prim of mesh.listPrimitives()) {
      const sourceMaterial = prim.getMaterial();
      const hex = colorFor(palette, displayName(meta.name), sourceMaterial ? sourceMaterial.getName() : null, id);
      const [r, g, b] = hexToLinear(hex).map((c) => Math.round(c * 255));
      const count = prim.getAttribute('POSITION').getCount();
      const colors = new Uint8Array(count * 3);
      for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
      for (const semantic of prim.listSemantics()) {
        if (semantic !== 'POSITION' && semantic !== 'NORMAL') prim.setAttribute(semantic, null);
      }
      prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setNormalized(true).setArray(colors));
      prim.setMaterial(material);
    }

    joinMesh(mesh);

    // Parts under a merge rule are folded into the first member of their group.
    const rule = mergeRuleFor(id, meta);
    let sourceName = systemsCfg.rename[displayName(meta.name)] ?? meta.name;
    if (rule) {
      const side = rule.side === false ? null : sideOf(meta.name);
      sourceName = side ? `${rule.as}.${side[0]}` : rule.as;
      const target = merged.get(sourceName);
      if (target) {
        for (const prim of mesh.listPrimitives()) target.node.getMesh().addPrimitive(prim);
        node.dispose();
        mesh.dispose();
        continue;
      }
    } else if (systemsCfg.rename[displayName(meta.name)]) {
      const side = sideOf(meta.name);
      if (side) sourceName = `${sourceName}.${side[0]}`;
    }

    let pid = partId(sourceName);
    if (usedIds.has(pid)) pid = `${pid}-${id}`;
    if (usedIds.has(pid)) throw new Error(`Duplicate part id ${pid}`);
    usedIds.add(pid);
    node.setName(pid);
    mesh.setName(pid);
    const entry = { node, meta, pid, sourceName };
    entries.push(entry);
    if (rule) merged.set(sourceName, entry);
  }
  for (const { node } of merged.values()) joinMesh(node.getMesh());

  const before = entries.reduce((n, e) => n + triangles(e.node.getMesh()), 0);
  const opt = systemsCfg.optimize[id];
  await doc.transform(
    dedup(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: opt.ratio, error: opt.error }),
    prune(),
  );

  let after = 0;
  for (const { node, meta, pid, sourceName } of entries) {
    const tris = triangles(node.getMesh());
    after += tris;
    const { min, max } = getBounds(node);
    const center = min.map((v, i) => round((v + max[i]) / 2));
    const radius = round(Math.hypot(...max.map((v, i) => v - min[i])) / 2);
    const english = displayName(sourceName);
    const names = resolveName(english);
    catalogue.push({
      id: pid,
      file: id,
      system: systemFor(id, meta),
      en: english,
      la: names.la,
      de: names.de,
      ta2: names.ta2,
      side: sideOf(sourceName),
      center,
      radius,
    });
  }

  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const outPath = path.join(outDir, `${id}.glb`);
  await io.write(outPath, doc);
  const bytes = (await stat(outPath)).size;
  const systems = [...new Set(catalogue.filter((p) => p.file === id).map((p) => p.system))];
  files.push({ id, url: `${id}.glb`, systems, shell: systemsCfg.shell.includes(id), parts: entries.length, triangles: after, bytes });
  console.log(`${id}: ${entries.length} parts, ${before} -> ${after} triangles, ${(bytes / 1024).toFixed(0)} kB`);
}

catalogue.push(...keptParts);
catalogue.sort((a, b) => a.id.localeCompare(b.id));
files.push(...keptFiles);
const fileOrder = exportCfg.files.map((file) => file.id);
files.sort((a, b) => fileOrder.indexOf(a.id) - fileOrder.indexOf(b.id));
const manifest = {
  version: 2,
  source: {
    name: 'Z-Anatomy',
    url: `https://github.com/${exportCfg.source.repo}`,
    commit: exportCfg.source.commit,
    license: 'CC BY-SA 4.0',
  },
  files,
  parts: catalogue,
};
await writeFile(path.join(outDir, 'parts.json'), JSON.stringify(manifest) + '\n');

// One row per distinct name (left and right share a row), for proofreading in a spreadsheet.
const rows = new Map();
const review = catalogue.map(({ system, en, la, de }) => ({ system, en, la, de }));
for (const part of review.sort((a, b) => a.system.localeCompare(b.system) || a.en.localeCompare(b.en))) {
  const key = `${part.system}|${part.en}`;
  if (!rows.has(key)) rows.set(key, part);
}
const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const csv = [
  ['system', 'english', 'latin', 'german'].join(';'),
  ...[...rows.values()].map((r) => [r.system, r.en, r.la, r.de].map(cell).join(';')),
];
await mkdir(path.join(root, 'content/review'), { recursive: true });
// The byte order mark makes Excel read the file as UTF-8.
await writeFile(path.join(root, 'content/review/names.csv'), '\uFEFF' + csv.join('\r\n') + '\r\n');

const count = (test) => [...rows.values()].filter(test).length;
console.log(
  `parts.json: ${catalogue.length} parts, ${rows.size} distinct names: ${count((r) => r.de)} German, ` +
    `${count((r) => !r.de && r.la)} Latin only, ${count((r) => !r.de && !r.la)} English only`,
);
