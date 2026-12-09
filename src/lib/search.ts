import type { Part } from './data/catalogue';

/**
 * Search over part names in German, English and Latin.
 *
 * Matching ignores case and accents and accepts "ae/oe/ue/ss" for umlauts
 * and "ß". Results are ranked: whole name, start of name, start of a word,
 * anywhere.
 */

export interface SearchEntry {
  part: Part;
  keys: string[];
}

/** Lower-case and strip accents: "Gefäß" -> "gefass". */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** The transliterated spelling: "Gefäß" -> "gefaess". */
function foldTransliterated(text: string): string {
  return fold(text.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
}

export function buildIndex(parts: Iterable<Part>): SearchEntry[] {
  const index: SearchEntry[] = [];
  for (const part of parts) {
    const keys = new Set<string>();
    for (const name of [part.de, part.en, part.la]) {
      if (!name) continue;
      keys.add(fold(name));
      keys.add(foldTransliterated(name));
    }
    index.push({ part, keys: [...keys] });
  }
  return index;
}

function rank(key: string, query: string): number {
  if (key === query) return 0;
  if (key.startsWith(query)) return 1;
  const at = key.indexOf(query);
  if (at < 0) return Infinity;
  return key[at - 1] === ' ' ? 2 : 3;
}

export function search(index: SearchEntry[], query: string, limit = 40): Part[] {
  const needle = fold(query);
  if (needle.length < 2) return [];
  const hits: { part: Part; rank: number; length: number }[] = [];
  for (const entry of index) {
    let best = Infinity;
    let length = 0;
    for (const key of entry.keys) {
      const r = rank(key, needle);
      if (r < best || (r === best && key.length < length)) {
        best = r;
        length = key.length;
      }
    }
    if (best !== Infinity) hits.push({ part: entry.part, rank: best, length });
  }
  hits.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.length - b.length ||
      a.part.en.localeCompare(b.part.en) ||
      // Left before right, so pairs stay together in a stable order.
      (a.part.side ?? '').localeCompare(b.part.side ?? ''),
  );
  return hits.slice(0, limit).map((hit) => hit.part);
}
