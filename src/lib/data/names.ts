import type { Part } from './catalogue';
import type { Language } from '../i18n.svelte';

/**
 * The name to show first. In German that is the German name; structures
 * without one are known by their Latin term in German anatomy, so Latin
 * comes before English there. In Latin it is the Latin term, and the
 * English name for the few parts that have none.
 */
export function partTitle(part: Part, language: Language): string {
  if (language === 'de') return part.de ?? part.la ?? part.en;
  if (language === 'la') return part.la ?? part.en;
  return part.en;
}

/**
 * The second line, unless the title already says the same: the Latin term,
 * or, when the title is Latin, the German name.
 */
export function partSubtitle(part: Part, language: Language): string | null {
  const second = language === 'la' ? (part.de ?? part.en) : part.la;
  if (!second) return null;
  return second.toLowerCase() === partTitle(part, language).toLowerCase() ? null : second;
}
