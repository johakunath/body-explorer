/**
 * Build the parts that differ in the female body from the HuBMAP Human
 * Reference Atlas organs (CC BY 4.0):
 *
 *   public/models/female.glb         pelvis, uterus, uterine tubes and ovaries, fitted into this project's body
 *   public/models/parts-female.json  their catalogue entries, and which parts of the male body they replace
 *
 * The source files are already glTF, so this step needs no Blender. What is
 * taken from which file, the placement and the colours are in
 * pipeline/config/female.json.
 *
 * Usage: node pipeline/female.mjs
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, getBounds, joinPrimitives, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { hexToLinear } from './lib/naming.mjs';
import { normalizeTerm } from './lib/names.mjs';

const FILE_ID = 'female';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache', 'hra');
const outDir = path.join(root, 'public', 'models');
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const config = await readJson(path.join(root, 'pipeline/config/female.json'));
const curated = new Map(
  Object.entries(await readJson(path.join(root, 'content/names/curated.json'))).map(([en, value]) => [normalizeTerm(en), value]),
);
const male = await readJson(path.join(outDir, 'parts.json'));
const maleIds = new Set(male.parts.map((p) => p.id));

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

/** Download the pinned source files, or reuse intact copies. */
async function fetchSources() {
  await mkdir(cacheDir, { recursive: true });
  const paths = [];
  for (const [name, expected] of Object.entries(config.source.files)) {
    const target = path.join(cacheDir, path.basename(name));
    const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');
    if (!existsSync(target) || sha256(await readFile(target)) !== expected) {
      const url = config.source.base + name;
      console.log(`download ${url}`);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (sha256(buffer) !== expected) throw new Error(`Checksum mismatch for ${name}: got ${sha256(buffer)}`);
      await writeFile(target, buffer);
    }
    paths.push(target);
  }
  return paths;
}

/** Apply a column-major 4x4 matrix to a point (w = 1) or a direction (w = 0). */
function apply(m, [x, y, z], w) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12] * w,
    m[1] * x + m[5] * y + m[9] * z + m[13] * w,
    m[2] * x + m[6] * y + m[10] * z + m[14] * w,
  ];
}

function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

const round = (v, digits = 4) => Number(v.toFixed(digits));

const out = new Document();
const buffer = out.createBuffer();
const scene = out.createScene('female');
const material = out.createMaterial('anatomy').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.6).setMetallicFactor(0);

// Collect the source meshes of every part, already moved into this project's body.
const pending = new Map(config.parts.map((part) => [part.id, { part, pattern: new RegExp(part.nodes), prims: [], found: [] }]));
for (const file of await fetchSources()) {
  const doc = await io.read(file);
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const target = [...pending.values()].find((entry) => entry.pattern.test(node.getName()));
    if (!target) continue;
    target.found.push(node.getName());
    const matrix = multiply(config.placement.matrix, node.getWorldMatrix());
    const [r, g, b] = hexToLinear(target.part.color).map((c) => Math.round(c * 255));
    for (const prim of mesh.listPrimitives()) {
      const source = prim.getAttribute('POSITION');
      const sourceNormals = prim.getAttribute('NORMAL');
      const count = source.getCount();
      const positions = new Float32Array(count * 3);
      const normals = new Float32Array(count * 3);
      const colors = new Uint8Array(count * 3);
      const v = [0, 0, 0];
      for (let i = 0; i < count; i++) {
        positions.set(apply(matrix, source.getElement(i, v), 1), i * 3);
        if (sourceNormals) {
          const n = apply(matrix, sourceNormals.getElement(i, v), 0);
          const length = Math.hypot(...n) || 1;
          normals.set(n.map((c) => c / length), i * 3);
        }
        colors.set([r, g, b], i * 3);
      }
      const indices = prim.getIndices();
      const created = out
        .createPrimitive()
        .setMaterial(material)
        .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(positions).setBuffer(buffer))
        .setAttribute('COLOR_0', out.createAccessor().setType('VEC3').setNormalized(true).setArray(colors).setBuffer(buffer));
      if (sourceNormals) created.setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(normals).setBuffer(buffer));
      if (indices) created.setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(indices.getArray())).setBuffer(buffer));
      target.prims.push(created);
    }
  }
}

const entries = [];
for (const { part, prims, found } of pending.values()) {
  if (!prims.length) throw new Error(`No source mesh matches ${part.nodes} for "${part.id}"`);
  if (maleIds.has(part.id)) throw new Error(`Part id "${part.id}" is already used in parts.json`);
  if (part.twin && !maleIds.has(part.twin)) throw new Error(`Twin "${part.twin}" of "${part.id}" is not in parts.json`);
  const mesh = out.createMesh(part.id);
  mesh.addPrimitive(prims.length > 1 ? joinPrimitives(prims) : prims[0]);
  if (prims.length > 1) for (const prim of prims) prim.dispose();
  const node = out.createNode(part.id).setMesh(mesh);
  scene.addChild(node);
  entries.push({ part, node, found });
}
for (const id of config.maleOnly) if (!maleIds.has(id)) throw new Error(`maleOnly: "${id}" is not in parts.json`);

const triangles = () => entries.reduce((n, { node }) => n + node.getMesh().listPrimitives()[0].getIndices().getCount() / 3, 0);
const before = triangles();
await out.transform(
  dedup(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: config.optimize.ratio, error: config.optimize.error }),
  prune(),
);
const after = triangles();

const parts = entries.map(({ part, node }) => {
  const { min, max } = getBounds(node);
  return {
    id: part.id,
    file: FILE_ID,
    system: part.system,
    en: part.en,
    la: part.la,
    // German names come only from the hand-checked list.
    de: curated.get(normalizeTerm(part.en))?.de ?? null,
    ta2: null,
    side: part.side,
    center: min.map((v, i) => round((v + max[i]) / 2)),
    radius: round(Math.hypot(...max.map((v, i) => v - min[i])) / 2),
    body: 'female',
    ...(part.twin ? { twin: part.twin } : {}),
  };
});

await out.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const outPath = path.join(outDir, `${FILE_ID}.glb`);
await io.write(outPath, out);
const bytes = (await stat(outPath)).size;

const fragment = {
  version: 1,
  source: { name: config.source.name, url: config.source.url, license: config.source.license },
  file: {
    id: FILE_ID,
    url: `${FILE_ID}.glb`,
    systems: [...new Set(parts.map((p) => p.system))],
    shell: false,
    parts: parts.length,
    triangles: after,
    bytes,
  },
  parts: parts.sort((a, b) => a.id.localeCompare(b.id)),
  /** Parts of the male body that the female body does not show. Those with a twin are replaced by it. */
  maleOnly: [...config.maleOnly, ...parts.filter((p) => p.twin).map((p) => p.twin)].sort(),
};
await writeFile(path.join(outDir, 'parts-female.json'), JSON.stringify(fragment) + '\n');

console.log(`${FILE_ID}: ${parts.length} parts, ${before} -> ${after} triangles, ${(bytes / 1024).toFixed(0)} kB`);
for (const part of parts) console.log(`  ${part.id} | ${part.system} | ${part.en} | ${part.la ?? '-'} | ${part.de ?? '-'}`);
