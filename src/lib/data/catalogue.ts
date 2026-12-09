/** Shape of public/models/parts.json, written by pipeline/optimize.mjs. */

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
}

export interface Catalogue {
  version: number;
  source: { name: string; url: string; commit: string; license: string };
  files: ModelFile[];
  parts: Part[];
}

export async function loadCatalogue(baseUrl: string): Promise<Catalogue> {
  const response = await fetch(`${baseUrl}parts.json`);
  if (!response.ok) throw new Error(`parts.json: ${response.status}`);
  return (await response.json()) as Catalogue;
}
