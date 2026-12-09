/**
 * Turn the raw Blender exports in .cache/raw into the files the app ships:
 *
 *   public/models/<file>.glb   colours baked into vertices, simplified, meshopt-compressed
 *   public/models/parts.json   catalogue of every part (id, names, side, system, position)
 *
 * Usage: node pipeline/optimize.mjs
 */
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, getBounds, joinPrimitives, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { colorFor, displayName, hexToLinear, parseTa2, partId, sideOf } from './lib/naming.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawDir = path.join(root, '.cache', 'raw');
const outDir = path.join(root, 'public', 'models');

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const exportCfg = await readJson(path.join(root, 'pipeline/config/export.json'));
const systemsCfg = await readJson(path.join(root, 'pipeline/config/systems.json'));
const palette = await readJson(path.join(root, 'pipeline/config/palette.json'));
const ta2 = parseTa2(await readFile(path.join(root, '.cache/z-anatomy/TA2.csv'), 'utf8'));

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

const round = (v, digits = 4) => Number(v.toFixed(digits));

await mkdir(outDir, { recursive: true });
const catalogue = [];
const files = [];
const usedIds = new Set();

for (const fileCfg of exportCfg.files) {
  const id = fileCfg.id;
  const doc = await io.read(path.join(rawDir, `${id}.glb`));
  const metaByName = new Map((await readJson(path.join(rawDir, `${id}.meta.json`))).map((m) => [m.name, m]));
  const docRoot = doc.getRoot();

  // One neutral material for everything; the look comes from vertex colours.
  const material = doc.createMaterial('anatomy').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.6).setMetallicFactor(0);

  const entries = [];
  for (const node of docRoot.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const meta = metaByName.get(node.getName());
    if (!meta) throw new Error(`No metadata for node "${node.getName()}" in ${id}`);

    for (const prim of mesh.listPrimitives()) {
      const sourceMaterial = prim.getMaterial();
      const hex = colorFor(palette, displayName(meta.name), sourceMaterial ? sourceMaterial.getName() : null);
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

    const prims = mesh.listPrimitives();
    if (prims.length > 1) {
      const joined = joinPrimitives(prims);
      for (const prim of prims) mesh.removePrimitive(prim);
      mesh.addPrimitive(joined);
    }

    let pid = partId(meta.name);
    if (usedIds.has(pid)) pid = `${pid}-${id}`;
    if (usedIds.has(pid)) throw new Error(`Duplicate part id ${pid}`);
    usedIds.add(pid);
    node.setName(pid);
    mesh.setName(pid);
    entries.push({ node, meta, pid });
  }

  const before = entries.reduce((n, e) => n + triangles(e.node.getMesh()), 0);
  const opt = systemsCfg.optimize[id];
  await doc.transform(
    dedup(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: opt.ratio, error: opt.error }),
    prune(),
  );

  let after = 0;
  for (const { node, meta, pid } of entries) {
    const tris = triangles(node.getMesh());
    after += tris;
    const { min, max } = getBounds(node);
    const center = min.map((v, i) => round((v + max[i]) / 2));
    const radius = round(Math.hypot(...max.map((v, i) => v - min[i])) / 2);
    const english = displayName(meta.name);
    const term = ta2.get(english.toLowerCase());
    catalogue.push({
      id: pid,
      file: id,
      system: systemFor(id, meta),
      en: english,
      la: term ? term.latin : null,
      ta2: term ? term.ta2 : null,
      side: sideOf(meta.name),
      group: meta.chain.filter((c) => c.endsWith('.g')).map((c) => c.replace(/\.g$/, '')),
      center,
      radius,
    });
  }

  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const outPath = path.join(outDir, `${id}.glb`);
  await io.write(outPath, doc);
  const bytes = (await stat(outPath)).size;
  files.push({ id, url: `${id}.glb`, parts: entries.length, triangles: after, bytes });
  console.log(`${id}: ${entries.length} parts, ${before} -> ${after} triangles, ${(bytes / 1024).toFixed(0)} kB`);
}

catalogue.sort((a, b) => a.id.localeCompare(b.id));
const manifest = {
  version: 1,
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

const withLatin = catalogue.filter((p) => p.la).length;
console.log(`parts.json: ${catalogue.length} parts, ${withLatin} with a Latin term`);
