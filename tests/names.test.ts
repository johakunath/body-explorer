import { describe, expect, it } from 'vitest';
import { createNameResolver, nameVariants, normalizeTerm } from '../pipeline/lib/names.mjs';
import { partSubtitle, partTitle } from '../src/lib/data/names';
import type { Part } from '../src/lib/data/catalogue';

describe('name resolver', () => {
  const resolve = createNameResolver({
    ta2: new Map([
      ['femur', { ta2: 1360, latin: 'Os femoris' }],
      ['sartorius', { ta2: 2609, latin: 'Musculus sartorius' }],
      ['trigeminal nerve', { ta2: 6192, latin: 'Nervus trigeminus' }],
      ['jejunum', { ta2: 2958, latin: 'Jejunum' }],
    ]),
    curated: {
      Femur: { de: 'Oberschenkelknochen' },
      'Sartorius muscle': { de: 'Schneidermuskel' },
      'Jejunum and ileum': { de: 'Leerdarm und Krummdarm', la: 'Jejunum et ileum' },
      'Trigeminal nerve (V)': { de: 'Drillingsnerv (V)' },
    },
  });

  it('compares names without case, accents or punctuation', () => {
    expect(normalizeTerm('Bulbo-urethral  gland')).toBe('bulbo urethral gland');
    expect(normalizeTerm('Rami pariétales')).toBe('rami parietales');
  });

  it('tries the spellings Terminologia Anatomica may use', () => {
    expect(nameVariants('Sartorius muscle')).toContain('sartorius');
    expect(nameVariants('Trigeminal nerve (V)')).toContain('trigeminal nerve');
    expect(nameVariants('Left renal vein')).toContain('renal vein');
  });

  it('joins the curated German name with the Latin term', () => {
    expect(resolve('Femur')).toEqual({ de: 'Oberschenkelknochen', la: 'Os femoris', ta2: 1360 });
    expect(resolve('Sartorius muscle')).toEqual({ de: 'Schneidermuskel', la: 'Musculus sartorius', ta2: 2609 });
    expect(resolve('Trigeminal nerve (V)').la).toBe('Nervus trigeminus');
  });

  it('lets the curated list set the Latin of parts this project merged', () => {
    expect(resolve('Jejunum and ileum')).toEqual({ de: 'Leerdarm und Krummdarm', la: 'Jejunum et ileum', ta2: null });
  });

  it('gives a German name only on an exact match', () => {
    // "Sartorius" alone is not in the curated list, although TA2 knows it.
    expect(resolve('Sartorius')).toEqual({ de: null, la: 'Musculus sartorius', ta2: 2609 });
    expect(resolve('Unknown thing')).toEqual({ de: null, la: null, ta2: null });
  });
});

describe('names on screen', () => {
  const part = (names: Partial<Part>): Part => ({
    id: 'x',
    file: 'organs',
    system: 'digestive',
    en: 'Spleen',
    la: null,
    de: null,
    ta2: null,
    side: null,
    center: [0, 0, 0],
    radius: 0.1,
    ...names,
  });

  it('shows German first, then Latin, then English', () => {
    expect(partTitle(part({ de: 'Milz', la: 'Splen' }), 'de')).toBe('Milz');
    expect(partTitle(part({ la: 'Splen' }), 'de')).toBe('Splen');
    expect(partTitle(part({}), 'de')).toBe('Spleen');
    expect(partTitle(part({ de: 'Milz', la: 'Splen' }), 'en')).toBe('Spleen');
  });

  it('adds Latin as a second line only when it says something new', () => {
    expect(partSubtitle(part({ de: 'Milz', la: 'Splen' }), 'de')).toBe('Splen');
    expect(partSubtitle(part({ la: 'Splen' }), 'de')).toBeNull();
    expect(partSubtitle(part({ en: 'Pancreas', la: 'Pancreas' }), 'en')).toBeNull();
    expect(partSubtitle(part({}), 'en')).toBeNull();
  });

  it('in Latin shows the Latin term, with the German name below', () => {
    expect(partTitle(part({ de: 'Milz', la: 'Splen' }), 'la')).toBe('Splen');
    expect(partTitle(part({ de: 'Milz' }), 'la')).toBe('Spleen');
    expect(partSubtitle(part({ de: 'Milz', la: 'Splen' }), 'la')).toBe('Milz');
    expect(partSubtitle(part({ la: 'Splen' }), 'la')).toBe('Spleen');
    expect(partSubtitle(part({ en: 'Trachea', la: 'Trachea' }), 'la')).toBeNull();
  });
});
