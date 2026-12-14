import { describe, expect, it } from 'vitest';
import { withFemale, type Catalogue, type FemaleFragment } from '../src/lib/data/catalogue';
import { GAME_TARGETS, TOURS } from '../src/lib/data/play';
import { PART_TEXTS, textFor } from '../src/lib/data/texts';
import catalogueJson from '../public/models/parts.json';
import femaleJson from '../public/models/parts-female.json';

const catalogue = withFemale(catalogueJson as unknown as Catalogue, femaleJson as unknown as FemaleFragment);
const parts = new Map(catalogue.parts.map((part) => [part.id, part]));

describe('short texts', () => {
  it('only name parts that exist in the catalogue', () => {
    expect(PART_TEXTS.flatMap((text) => text.ids).filter((id) => !parts.has(id))).toEqual([]);
  });

  it('give every part one text at most', () => {
    const ids = PART_TEXTS.flatMap((text) => text.ids);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('share a text only among parts of one system', () => {
    for (const text of PART_TEXTS) {
      expect(new Set(text.ids.map((id) => parts.get(id)!.system)).size).toBe(1);
    }
  });

  it('have both depths in German and English, the one for children being the shorter', () => {
    for (const text of PART_TEXTS) {
      for (const locale of ['de', 'en'] as const) {
        const kids = text.kids[locale].trim();
        const adults = text.adults[locale].trim();
        expect(kids).not.toBe('');
        expect(adults).not.toBe('');
        expect(kids.length).toBeLessThanOrEqual(170);
        expect(adults.length).toBeLessThanOrEqual(300);
        expect(kids.length).toBeLessThan(adults.length);
      }
    }
  });

  it('cover every part of the game and the tours', () => {
    const ids = [
      ...GAME_TARGETS.flatMap((target) => target.ids),
      ...TOURS.flatMap((tour) => tour.steps.flatMap((step) => [step.part, ...(step.with ?? [])])),
    ];
    expect(ids.filter((id) => !textFor(id))).toEqual([]);
  });

  it('find the text of a part, and none where nothing is written', () => {
    expect(textFor('liver')?.kids.de).toContain('Leber');
    expect(textFor('kidney-r')).toBe(textFor('kidney-l'));
    expect(textFor('atlas-c1')).toBeNull();
  });
});
