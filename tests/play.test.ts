import { describe, expect, it } from 'vitest';
import type { Catalogue, Part } from '../src/lib/data/catalogue';
import { linkToPart, partFromHash } from '../src/lib/data/partLinks';
import { GAME_TARGETS, shuffled, TOURS } from '../src/lib/data/play';
import { SYSTEM_BY_ID } from '../src/lib/data/systems';
import catalogueJson from '../public/models/parts.json';

const catalogue = catalogueJson as unknown as Catalogue;
const parts = new Map<string, Part>(catalogue.parts.map((p) => [p.id, p]));

describe('game and tours', () => {
  it('only name parts that exist in the catalogue', () => {
    const ids = [
      ...GAME_TARGETS.flatMap((target) => target.ids),
      ...TOURS.flatMap((tour) => tour.steps.flatMap((step) => [step.part, ...(step.with ?? [])])),
    ];
    expect(ids.filter((id) => !parts.has(id))).toEqual([]);
  });

  it('name every answer and step heading in Latin as well', () => {
    const names = [
      ...GAME_TARGETS.map((target) => target.name),
      ...TOURS.flatMap((tour) => tour.steps.flatMap((step) => (step.name ? [step.name] : []))),
    ];
    for (const name of names) expect(name.la.trim()).not.toBe('');
  });

  it('have every text in German and English', () => {
    const texts = [
      ...GAME_TARGETS.flatMap((target) => [target.name, target.question]),
      ...TOURS.flatMap((tour) => [tour.title, ...tour.steps.flatMap((step) => [step, ...(step.name ? [step.name] : [])])]),
    ];
    for (const text of texts) {
      expect(text.de.trim()).not.toBe('');
      expect(text.en.trim()).not.toBe('');
    }
  });

  it('a game target lies in one system, which is not switched off for its round', () => {
    for (const target of GAME_TARGETS) {
      const systems = new Set(target.ids.map((id) => parts.get(id)!.system));
      expect(systems.size).toBe(1);
      for (const system of target.without ?? []) {
        expect(SYSTEM_BY_ID.has(system)).toBe(true);
        expect(systems.has(system)).toBe(false);
      }
    }
  });

  it('shuffles without losing or repeating anything', () => {
    const items = [1, 2, 3, 4, 5, 6];
    expect(shuffled(items).sort()).toEqual(items);
    expect(shuffled(items, () => 0)).toEqual([2, 3, 4, 5, 6, 1]);
  });
});

describe('links to a part', () => {
  it('open a part by its id or by any name the search knows', () => {
    expect(partFromHash('#spleen', parts)).toBe('spleen');
    expect(partFromHash('#milz', parts)).toBe('spleen');
    expect(partFromHash('#Speiser%C3%B6hre', parts)).toBe('oesophagus');
  });

  it('ignore an empty, unknown or broken address', () => {
    expect(partFromHash('', parts)).toBeNull();
    expect(partFromHash('#', parts)).toBeNull();
    expect(partFromHash('#xyzzy-not-a-part', parts)).toBeNull();
    expect(partFromHash('#%E0%A4%A', parts)).toBeNull();
  });

  it('are built from the page address without an old fragment', () => {
    expect(linkToPart('kidney-l', { origin: 'https://example.org', pathname: '/body-explorer/' })).toBe(
      'https://example.org/body-explorer/#kidney-l',
    );
  });
});
