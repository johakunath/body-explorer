/**
 * Download the pinned Z-Anatomy source files into .cache/z-anatomy and verify
 * their checksums. Files that are already present and intact are kept.
 *
 * Usage: node pipeline/fetch-source.mjs
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  // bsdtar ships with Windows 10+, macOS and most Linux distributions and reads zip archives.
  execFileSync('tar', ['-xf', path.join(cacheDir, 'Z-Anatomy.zip'), '-C', cacheDir, source.blend], { stdio: 'inherit' });
}
console.log(`ready    ${path.relative(root, blend)}`);
