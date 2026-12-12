import { buildIndex, search } from '../search';
import type { Part } from './catalogue';

/**
 * Links to a part: `…/#spleen` opens the app on the spleen. The text after
 * the `#` is a part id, or any name the search understands (`#milz`).
 */
export function partFromHash(hash: string, parts: Map<string, Part>): string | null {
  let text: string;
  try {
    text = decodeURIComponent(hash.replace(/^#/, '')).trim();
  } catch {
    return null;
  }
  if (!text) return null;
  if (parts.has(text)) return text;
  return search(buildIndex(parts.values()), text, 1)[0]?.id ?? null;
}

/** The address that opens the app on the given part. */
export function linkToPart(id: string, location: { origin: string; pathname: string }): string {
  return `${location.origin}${location.pathname}#${encodeURIComponent(id)}`;
}
