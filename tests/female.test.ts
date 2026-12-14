import { describe, expect, it } from 'vitest';
import { inBody, withFemale, type Catalogue, type FemaleFragment } from '../src/lib/data/catalogue';
import { partFromHash } from '../src/lib/data/partLinks';
import { GAME_TARGETS, TOURS } from '../src/lib/data/play';
import catalogueJson from '../public/models/parts.json';
import femaleJson from '../public/models/parts-female.json';

const male = catalogueJson as unknown as Catalogue;
const female = femaleJson as unknown as FemaleFragment;
const catalogue = withFemale(male, female);
const parts = new Map(catalogue.parts.map((part) => [part.id, part]));

describe('female body', () => {
  it('adds its parts without reusing an id', () => {
    expect(parts.size).toBe(male.parts.length + female.parts.length);
    expect(catalogue.files.at(-1)).toMatchObject({ id: 'female', body: 'female' });
  });

  it('marks what only one body has', () => {
    expect(parts.get('uterus')?.body).toBe('female');
    expect(parts.get('prostate')?.body).toBe('male');
    expect(parts.get('liver')?.body).toBeUndefined();
    expect(inBody(parts.get('liver')!, 'female')).toBe(true);
    expect(inBody(parts.get('prostate')!, 'female')).toBe(false);
    expect(inBody(parts.get('uterus')!, 'male')).toBe(false);
  });

  it('only hides parts that exist', () => {
    expect(female.maleOnly.filter((id) => !male.parts.some((part) => part.id === id))).toEqual([]);
  });

  it('pairs each replaced bone with its twin, in the same system and on the same side', () => {
    const twins = female.parts.filter((part) => part.twin);
    expect(twins.map((part) => part.id).sort()).toEqual([
      'female-coccyx',
      'female-hip-bone-l',
      'female-hip-bone-r',
      'female-sacrum',
    ]);
    for (const part of twins) {
      const other = parts.get(part.twin!)!;
      expect(other.twin).toBe(part.id);
      expect(other.body).toBe('male');
      expect(other.system).toBe(part.system);
      expect(other.side).toBe(part.side);
      expect(other.de).toBe(part.de);
      // The fitted bone lies where the one it replaces lies.
      const distance = Math.hypot(...part.center.map((v, i) => v - other.center[i]));
      expect(distance).toBeLessThan(0.04);
    }
  });

  it('has a German name for every part', () => {
    expect(female.parts.filter((part) => !part.de).map((part) => part.id)).toEqual([]);
  });

  it('keeps every system that the male body has, except the skin', () => {
    const systems = (body: 'male' | 'female') =>
      [...new Set(catalogue.parts.filter((part) => inBody(part, body)).map((part) => part.system))].sort();
    expect(systems('male').filter((system) => !systems('female').includes(system))).toEqual(['skin']);
  });

  it('leaves the parts of the game and the tours in both bodies', () => {
    const ids = [
      ...GAME_TARGETS.flatMap((target) => target.ids),
      ...TOURS.flatMap((tour) => tour.steps.flatMap((step) => [step.part, ...(step.with ?? [])])),
    ];
    expect(ids.filter((id) => parts.get(id)?.body)).toEqual([]);
  });

  it('opens links to parts of either body', () => {
    expect(partFromHash('#uterus', parts)).toBe('uterus');
    expect(partFromHash('#Geb%C3%A4rmutter', parts)).toBe('uterus');
    expect(partFromHash('#prostata', parts)).toBe('prostate');
  });
});
