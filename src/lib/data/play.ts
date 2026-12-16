import gameJson from '../../../content/play/game.json';
import toursJson from '../../../content/play/tours.json';
import type { SystemId } from './catalogue';
import type { Language, Locale } from '../i18n.svelte';

/** One round of the "find it" game. Texts live in content/play/game.json. */
export interface GameTarget {
  /** The answer, also in Latin for the language button's third choice. */
  name: Record<Language, string>;
  question: Record<Locale, string>;
  /** Tapping any of these parts counts as found. */
  ids: string[];
  /**
   * Systems switched off for the round because they cover the target. The
   * systems that are off when the app opens (muscles, skin, …) are always
   * switched off as well.
   */
  without?: SystemId[];
}

export interface TourStep {
  /** The part the camera flies to. */
  part: string;
  /** Parts highlighted together with it. */
  with?: string[];
  /** Heading, when the step shows a group rather than the single part. */
  name?: Record<Language, string>;
  de: string;
  en: string;
}

/** A guided walk through a few parts. Texts live in content/play/tours.json. */
export interface Tour {
  id: string;
  title: Record<Locale, string>;
  steps: TourStep[];
}

export type PlayMode = { kind: 'game' } | { kind: 'tour'; tour: Tour };

export const GAME_TARGETS = gameJson as GameTarget[];
export const TOURS = toursJson as Tour[];

/** A copy in random order (Fisher-Yates). */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
