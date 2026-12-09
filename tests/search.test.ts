import { describe, expect, it } from 'vitest';
import type { Part } from '../src/lib/data/catalogue';
import { buildIndex, fold, search } from '../src/lib/search';

function part(id: string, en: string, de: string | null, la: string | null, side: Part['side'] = null): Part {
  return { id, file: 'organs', system: 'digestive', en, de, la, ta2: null, side, center: [0, 0, 0], radius: 0.1 };
}

const index = buildIndex([
  part('kidney-r', 'Kidney', 'Niere', 'Ren', 'right'),
  part('kidney-l', 'Kidney', 'Niere', 'Ren', 'left'),
  part('renal-pelvis-l', 'Renal pelvis', 'Nierenbecken', 'Pelvis renalis', 'left'),
  part('suprarenal-gland-l', 'Suprarenal gland', 'Nebenniere', 'Glandula suprarenalis', 'left'),
  part('left-renal-vein', 'Left renal vein', 'Linke Nierenvene', 'Vena renalis sinistra'),
  part('spleen', 'Spleen', 'Milz', 'Splen'),
  part('oesophagus', 'Oesophagus', 'Speiseröhre', 'Oesophagus'),
  part('great-saphenous-vein-l', 'Great saphenous vein', 'Große Rosenvene', 'Vena saphena magna', 'left'),
  part('sartorius-l', 'Sartorius muscle', null, 'Musculus sartorius', 'left'),
]);

const ids = (query: string) => search(index, query).map((p) => p.id);

describe('search', () => {
  it('folds case, accents and ß', () => {
    expect(fold('Gefäß')).toBe('gefass');
    expect(fold('  Rami pariétales ')).toBe('rami parietales');
  });

  it('needs at least two characters', () => {
    expect(ids('n')).toEqual([]);
    expect(ids(' ')).toEqual([]);
  });

  it('finds parts by German, English and Latin name', () => {
    expect(ids('Milz')).toEqual(['spleen']);
    expect(ids('spleen')).toEqual(['spleen']);
    expect(ids('splen')).toEqual(['spleen']);
    expect(ids('sartorius')).toEqual(['sartorius-l']);
  });

  it('accepts umlauts typed as ae, oe, ue and ß as ss', () => {
    expect(ids('speiseroehre')).toEqual(['oesophagus']);
    expect(ids('speiserohre')).toEqual(['oesophagus']);
    expect(ids('SPEISERÖHRE')).toEqual(['oesophagus']);
    expect(ids('grosse rosen')).toEqual(['great-saphenous-vein-l']);
  });

  it('ranks whole names first, then name starts, word starts and the rest', () => {
    expect(ids('niere')).toEqual([
      'kidney-l', // whole name, left before right
      'kidney-r',
      'renal-pelvis-l', // starts with the query
      'left-renal-vein', // a later word starts with it
      'suprarenal-gland-l', // contains it
    ]);
  });

  it('limits the number of results', () => {
    expect(search(index, 'en', 2)).toHaveLength(2);
  });
});
