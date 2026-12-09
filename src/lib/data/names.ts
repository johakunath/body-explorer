import type { Part } from './catalogue';
import type { Locale } from '../i18n.svelte';

/**
 * The name to show first. In German that is the German name; structures
 * without one are known by their Latin term in German anatomy, so Latin
 * comes before English there.
 */
export function partTitle(part: Part, locale: Locale): string {
  if (locale === 'de') return part.de ?? part.la ?? part.en;
  return part.en;
}

/** The Latin term as a second line, unless the title already says the same. */
export function partSubtitle(part: Part, locale: Locale): string | null {
  if (!part.la) return null;
  return part.la.toLowerCase() === partTitle(part, locale).toLowerCase() ? null : part.la;
}
