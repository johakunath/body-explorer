/**
 * Shape of public/models/parts.json, written by pipeline/optimize.mjs, and of
 * public/models/parts-female.json, written by pipeline/female.mjs.
 */

/** The two bodies the app can show. Most parts belong to both. */
export type Body = 'male' | 'female';

export type SystemId =
  | 'skeleton'
  | 'joints'
  | 'muscles'
  | 'cardiovascular'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'endocrine'
  | 'immune'
  | 'skin';

export interface Part {
  id: string;
  /** Which .glb file holds the geometry. */
  file: string;
  system: SystemId;
  /** English name from Terminologia Anatomica as used by Z-Anatomy. */
  en: string;
  /** Latin term, when the English name has an entry in TA2. */
  la: string | null;
  /** German name, when one is known. */
  de: string | null;
  ta2: number | null;
  side: 'left' | 'right' | null;
  /** Centre and radius of the bounding box in metres, Y up. */
  center: [number, number, number];
  radius: number;
  /** Set for parts that only one body has; parts without it are shown in both. */
  body?: Body;
  /** The part that takes this one's place in the other body (the hip bones, sacrum and coccyx). */
  twin?: string;
}

export interface ModelFile {
  id: string;
  url: string;
  /** Body systems that have parts in this file. */
  systems: SystemId[];
  /** A see-through outer shell (the skin): drawn translucent and never picked. */
  shell: boolean;
  parts: number;
  triangles: number;
  bytes: number;
  /** Set for a file that only one body needs; it is not downloaded for the other. */
  body?: Body;
}

/** What the female body adds to the catalogue and takes away from it. */
export interface FemaleFragment {
  version: number;
  source: { name: string; url: string; license: string };
  file: ModelFile;
  parts: Part[];
  /** Ids of parts in parts.json that the female body does not show. */
  maleOnly: string[];
}

export interface Catalogue {
  version: number;
  source: { name: string; url: string; commit: string; license: string };
  files: ModelFile[];
  parts: Part[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

/** Without `withFemaleBody` the catalogue holds the male body alone, and nothing of the other is fetched. */
export async function loadCatalogue(baseUrl: string, withFemaleBody: boolean): Promise<Catalogue> {
  if (!withFemaleBody) return fetchJson<Catalogue>(`${baseUrl}parts.json`);
  const [catalogue, female] = await Promise.all([
    fetchJson<Catalogue>(`${baseUrl}parts.json`),
    fetchJson<FemaleFragment>(`${baseUrl}parts-female.json`),
  ]);
  return withFemale(catalogue, female);
}

/** One catalogue for both bodies: every part says which body it belongs to, if not both. */
export function withFemale(catalogue: Catalogue, female: FemaleFragment): Catalogue {
  const maleOnly = new Set(female.maleOnly);
  const twinOf = new Map(female.parts.flatMap((part) => (part.twin ? [[part.twin, part.id] as const] : [])));
  const parts = catalogue.parts.map((part): Part => {
    if (!maleOnly.has(part.id)) return part;
    const twin = twinOf.get(part.id);
    return twin ? { ...part, body: 'male', twin } : { ...part, body: 'male' };
  });
  return {
    ...catalogue,
    files: [...catalogue.files, { ...female.file, body: 'female' }],
    parts: [...parts, ...female.parts.map((part): Part => ({ ...part, body: 'female' }))],
  };
}

/** Whether a part is shown in the given body. */
export function inBody(part: Part, body: Body): boolean {
  return !part.body || part.body === body;
}
