import textsJson from '../../../content/texts/parts.json';
import type { Locale } from '../i18n.svelte';

/**
 * A short explanation of one part, or of several parts that belong together
 * (the lobes of the lungs). Texts live in content/texts/parts.json.
 */
export interface PartText {
  /** The parts that show this text. A part belongs to one text at most. */
  ids: string[];
  /** One or two sentences a child can follow. */
  kids: Record<Locale, string>;
  /** A few sentences more, for adults. */
  adults: Record<Locale, string>;
}

export const PART_TEXTS = textsJson as PartText[];

const BY_ID = new Map(PART_TEXTS.flatMap((text) => text.ids.map((id) => [id, text] as const)));

/** The explanation shown with a part, if one has been written. */
export function textFor(id: string): PartText | null {
  return BY_ID.get(id) ?? null;
}
