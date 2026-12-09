import { describe, expect, it } from 'vitest';
import { colorFor, displayName, hexToLinear, parseTa2, partId, sideOf } from '../pipeline/lib/naming.mjs';

describe('part naming', () => {
  it('reads the body side from the source suffix', () => {
    expect(sideOf('Femur.l')).toBe('left');
    expect(sideOf('Femur.r')).toBe('right');
    expect(sideOf('Liver')).toBeNull();
  });

  it('strips side suffixes and the brackets of inconstant structures', () => {
    expect(displayName('Femur.l')).toBe('Femur');
    expect(displayName('(Accessory parotid gland).r')).toBe('Accessory parotid gland');
    expect(displayName("Genital systems'")).toBe('Genital systems');
  });

  it('drops the editorial marks of the source', () => {
    expect(displayName("Semispinalis capitis (//Posterior '').l")).toBe('Semispinalis capitis');
    expect(displayName('Hoffa fat pad*.r')).toBe('Hoffa fat pad');
    expect(displayName('Atlas (C1)')).toBe('Atlas (C1)');
  });

  it('builds stable, URL-safe ids', () => {
    expect(partId('Femur.l')).toBe('femur-l');
    expect(partId('Atlas (C1)')).toBe('atlas-c1');
    expect(partId('Apicoposterior segmental bronchus of left lung (BI+BII)')).toBe(
      'apicoposterior-segmental-bronchus-of-left-lung-bi-bii',
    );
  });
});

describe('palette', () => {
  const palette = {
    fallback: '#000000',
    materials: { Organ: '#111111', 'Bone-*': '#222222' },
    parts: [{ part: '^Liver$', material: 'Organ', color: '#333333' }],
  };

  it('prefers part rules, then exact materials, then material families', () => {
    expect(colorFor(palette, 'Liver', 'Organ')).toBe('#333333');
    expect(colorFor(palette, 'Liver', 'Ligament')).toBe('#000000');
    expect(colorFor(palette, 'Spleen', 'Organ')).toBe('#111111');
    expect(colorFor(palette, 'Femur', 'Bone-3')).toBe('#222222');
    expect(colorFor(palette, 'Femur', null)).toBe('#000000');
  });

  it('lets a model file override the shared material colours', () => {
    const perFile = {
      ...palette,
      parts: [...palette.parts, { part: '^Iris$', file: 'nerves', color: '#444444' }],
      files: { vessels: { '*': '#555555', Artery: '#666666' }, joints: { 'Bone-*': '#777777' } },
    };
    expect(colorFor(perFile, 'Aorta', 'Artery', 'vessels')).toBe('#666666');
    expect(colorFor(perFile, 'Aorta', 'Organ', 'vessels')).toBe('#555555');
    expect(colorFor(perFile, 'Femur', 'Bone-3', 'joints')).toBe('#777777');
    expect(colorFor(perFile, 'Spleen', 'Organ', 'joints')).toBe('#111111');
    expect(colorFor(perFile, 'Spleen', 'Organ', 'organs')).toBe('#111111');
    expect(colorFor(perFile, 'Iris', 'Organ', 'nerves')).toBe('#444444');
    expect(colorFor(perFile, 'Iris', 'Organ', 'organs')).toBe('#111111');
  });

  it('converts sRGB hex to linear RGB', () => {
    expect(hexToLinear('#000000')).toEqual([0, 0, 0]);
    expect(hexToLinear('#FFFFFF')).toEqual([1, 1, 1]);
    expect(hexToLinear('#808080')[0]).toBeCloseTo(0.2158, 3);
  });
});

describe('TA2 term list', () => {
  it('maps English names to Latin terms', () => {
    const terms = parseTa2('﻿\n"TA2ID;English;Latin;Français"\n"1360;Femur;Os femoris;Fémur"\n');
    expect(terms.get('femur')).toEqual({ ta2: 1360, latin: 'Os femoris' });
    expect(terms.size).toBe(1);
  });
});
