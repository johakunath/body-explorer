/**
 * Run the Blender export headless. The source .blend embeds a Python script, so
 * Blender is always started with auto-execution disabled.
 *
 * Blender is found via the BLENDER environment variable, then PATH, then the
 * default install folders.
 *
 * Usage: node pipeline/run-blender.mjs [file_id ...]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { source } = JSON.parse(await readFile(path.join(root, 'pipeline/config/export.json'), 'utf8'));

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const candidates = [];
  if (process.platform === 'win32') {
    const base = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Blender Foundation');
    if (existsSync(base)) {
      for (const dir of readdirSync(base).sort().reverse()) candidates.push(path.join(base, dir, 'blender.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Blender.app/Contents/MacOS/Blender');
  }
  return candidates.find((c) => existsSync(c)) ?? 'blender';
}

const blend = path.join(root, '.cache', 'z-anatomy', source.blend);
if (!existsSync(blend)) throw new Error('Source file missing. Run "npm run models:fetch" first.');

const result = spawnSync(
  findBlender(),
  [
    '--background',
    '--factory-startup',
    '--disable-autoexec',
    blend,
    '--python',
    path.join(root, 'pipeline/blender/export_systems.py'),
    '--',
    path.join(root, 'pipeline/config/export.json'),
    path.join(root, '.cache', 'raw'),
    ...process.argv.slice(2),
  ],
  { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
);

const lines = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.split(/\r?\n/);
for (const line of lines) {
  if (/^EXPORTED|^EXPORT_DONE|Traceback|Error/.test(line)) console.log(line);
}
if (result.error) throw result.error;
if (!lines.some((l) => l.startsWith('EXPORT_DONE'))) {
  console.error(lines.slice(-40).join('\n'));
  process.exit(1);
}
