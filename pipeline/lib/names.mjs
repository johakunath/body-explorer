/**
 * Resolve the Latin and German name of a part from its English source name.
 *
 * German names come only from the hand-checked list in content/names/curated.json.
 * Latin comes from Terminologia Anatomica 2 as distributed with Z-Anatomy,
 * unless the curated list sets it (for parts this project merged or renamed).
 */

/** Lower-case, accent-free, punctuation-free form used to compare names. */
export function normalizeTerm(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * The spellings under which a source name may be listed in TA2, most specific
 * first: "Sartorius muscle" is also tried as "sartorius", and
 * "Trigeminal nerve (V)" as "trigeminal nerve".
 */
export function nameVariants(english) {
  const variants = [];
  const add = (text) => {
    const key = normalizeTerm(text);
    if (key && !variants.includes(key)) variants.push(key);
  };
  add(english);
  const plain = english.replace(/\s*\([^)]*\)/g, '').trim();
  add(plain);
  for (const base of [english, plain]) {
    add(base.replace(/\s+muscles?$/i, ''));
    if (!/muscles?$/i.test(base)) add(`${base} muscle`);
    add(base.replace(/^(left|right)\s+/i, ''));
  }
  return variants;
}

/**
 * @param {object} sources
 * @param {Map<string, {ta2: number, latin: string}>} sources.ta2  by English name
 * @param {Record<string, {de?: string, la?: string}>} sources.curated  by English name
 */
export function createNameResolver({ ta2, curated }) {
  const ta2ByKey = new Map();
  for (const [english, term] of ta2) {
    const key = normalizeTerm(english);
    if (!ta2ByKey.has(key)) ta2ByKey.set(key, term);
  }
  const curatedByKey = new Map(Object.entries(curated).map(([english, value]) => [normalizeTerm(english), value]));

  return function resolve(english) {
    const variants = nameVariants(english);
    // Curated names must match the source name exactly; only the TA2 lookup tries other spellings.
    const own = curatedByKey.get(variants[0]) ?? {};
    let term = null;
    for (const key of variants) {
      term = ta2ByKey.get(key) ?? null;
      if (term) break;
    }
    return {
      la: own.la ?? (term ? term.latin : null),
      ta2: term ? term.ta2 : null,
      de: own.de ?? null,
    };
  };
}
