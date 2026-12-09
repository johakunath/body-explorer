/** Helpers that turn Z-Anatomy object names into stable ids and display names. */

const SIDE = /\.([lr])$/;

/** "Femur.l" -> "left"; "Liver" -> null */
export function sideOf(sourceName) {
  const m = SIDE.exec(sourceName);
  if (!m) return null;
  return m[1] === 'l' ? 'left' : 'right';
}

/**
 * Display name without side suffix or the brackets Terminologia Anatomica uses
 * for inconstant structures: "(Accessory parotid gland).l" -> "Accessory parotid gland".
 */
export function displayName(sourceName) {
  let name = sourceName.replace(SIDE, '').trim();
  name = name.replace(/'+$/, '');
  // Editorial marks of the source: "(//Posterior '')" alternatives and "*" for non-TA terms.
  name = name.replace(/\s*\(\/\/[^)]*\)/g, '').replace(/\*/g, '');
  const bracketed = /^[([]([^()]+)[)\]]$/.exec(name);
  if (bracketed) name = bracketed[1];
  return name.replace(/\s+/g, ' ').trim();
}

/** URL- and filename-safe id: "Atlas (C1)" -> "atlas-c1"; "Femur.l" -> "femur-l" */
export function partId(sourceName) {
  const m = SIDE.exec(sourceName);
  const base = displayName(sourceName)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\+/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return m ? `${base}-${m[1]}` : base;
}

/** "#E9E1CF" -> linear RGB triple in 0..1 (glTF vertex colours are linear). */
export function hexToLinear(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
}

/**
 * Resolve a part's colour for one material slot from the palette config:
 * part rules first, then the colours of its model file, then the shared
 * material colours.
 *
 * @param {any} palette  pipeline/config/palette.json
 * @param {string} partName
 * @param {string | null} materialName
 * @param {string | null} [fileId]
 * @returns {string} hex colour
 */
export function colorFor(palette, partName, materialName, fileId = null) {
  for (const rule of palette.parts) {
    if (!new RegExp(rule.part, 'i').test(partName)) continue;
    if (rule.material && rule.material !== materialName) continue;
    if (rule.file && rule.file !== fileId) continue;
    return rule.color;
  }
  const family = materialName ? materialName.replace(/-[^-]*$/, '-*') : null;
  const fileColors = (fileId && palette.files?.[fileId]) || null;
  for (const colors of [fileColors, palette.materials]) {
    if (!colors) continue;
    if (materialName && colors[materialName]) return colors[materialName];
    if (family && colors[family]) return colors[family];
    if (colors['*']) return colors['*'];
  }
  return palette.fallback;
}

/** Parse Z-Anatomy's TA2.csv (one quoted, semicolon-separated string per line). */
export function parseTa2(text) {
  const byEnglish = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^﻿/, '').replace(/^"|"$/g, '');
    const cols = line.split(';');
    if (cols.length < 3 || !/^\d+$/.test(cols[0])) continue;
    const english = cols[1].trim().toLowerCase();
    if (english && !byEnglish.has(english)) {
      byEnglish.set(english, { ta2: Number(cols[0]), latin: cols[2].trim() });
    }
  }
  return byEnglish;
}
