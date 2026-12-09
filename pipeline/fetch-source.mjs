/**
 * Download the pinned Z-Anatomy source files into .cache/z-anatomy and verify
 * their checksums. Files that are already present and intact are kept.
 *
 * Usage: node pipeline/fetch-source.mjs
 */
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import yauzl from 'yauzl';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache', 'z-anatomy');
const { source } = JSON.parse(await readFile(path.join(root, 'pipeline/config/export.json'), 'utf8'));

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

await mkdir(cacheDir, { recursive: true });
for (const [name, expected] of Object.entries(source.files)) {
  const target = path.join(cacheDir, name);
  if (existsSync(target) && sha256(await readFile(target)) === expected) {
    console.log(`ok       ${name}`);
    continue;
  }
  const url = `https://raw.githubusercontent.com/${source.repo}/${source.commit}/${name}`;
  console.log(`download ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const actual = sha256(buffer);
  if (actual !== expected) throw new Error(`Checksum mismatch for ${name}: expected ${expected}, got ${actual}`);
  await writeFile(target, buffer);
}

const blend = path.join(cacheDir, source.blend);
if (!existsSync(blend)) {
  console.log(`extract  ${source.blend}`);
  await extractEntry(path.join(cacheDir, 'Z-Anatomy.zip'), source.blend, blend);
}
console.log(`ready    ${path.relative(root, blend)}`);

/** Extract one entry of a zip archive to `target`, streaming so the 300 MB file never sits in memory. */
function extractEntry(zipPath, entryName, target) {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (openError, zip) => {
      if (openError) return reject(openError);
      let found = false;
      zip.on('error', reject);
      zip.on('end', () => {
        if (!found) reject(new Error(`${entryName} not found in ${path.basename(zipPath)}`));
      });
      zip.on('entry', (entry) => {
        if (entry.fileName !== entryName) return zip.readEntry();
        found = true;
        zip.openReadStream(entry, async (streamError, stream) => {
          if (streamError) return reject(streamError);
          try {
            await mkdir(path.dirname(target), { recursive: true });
            // Write to a temporary name first so an interrupted run never leaves a truncated file behind.
            await pipeline(stream, createWriteStream(`${target}.part`));
            await rename(`${target}.part`, target);
            zip.close();
            resolve();
          } catch (error) {
            reject(error);
          }
        });
      });
      zip.readEntry();
    });
  });
}
