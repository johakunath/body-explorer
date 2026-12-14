/**
 * Look up parts in public/models/parts.json and parts-female.json without opening the files.
 *
 * Usage: npm run parts -- <text>     parts whose id or a name contains the text
 *        npm run parts               summary: model files and parts per system
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (name) => JSON.parse(await readFile(path.join(root, 'public/models', name), 'utf8'));
const catalogue = await readJson('parts.json');
// The parts only the female body has (pipeline/female.mjs) are listed with the rest.
const female = await readJson('parts-female.json');
catalogue.files.push(female.file);
catalogue.parts.push(...female.parts);
const LIMIT = 40;

const fold = (text) =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');

const query = fold(process.argv.slice(2).join(' ').trim());

if (!query) {
  for (const file of catalogue.files) {
    console.log(`${file.url}: ${file.parts} parts, ${file.triangles} triangles, ${Math.round(file.bytes / 1024)} kB`);
  }
  const perSystem = {};
  for (const part of catalogue.parts) {
    const count = (perSystem[part.system] ??= { parts: 0, german: 0 });
    count.parts++;
    if (part.de) count.german++;
  }
  for (const [system, count] of Object.entries(perSystem)) {
    console.log(`${system}: ${count.parts} parts, ${count.german} with a German name`);
  }
  console.log(`total: ${catalogue.parts.length} parts`);
} else {
  const hits = catalogue.parts.filter((part) =>
    [part.id, part.en, part.la, part.de].some((name) => name && fold(name).includes(query)),
  );
  for (const part of hits.slice(0, LIMIT)) {
    console.log([part.id, part.system, part.file, part.en, part.la ?? '-', part.de ?? '-'].join(' | '));
  }
  if (hits.length > LIMIT) console.log(`… ${hits.length - LIMIT} more`);
  if (!hits.length) console.log('nothing found');
}
