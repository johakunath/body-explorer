import IconBone from '@tabler/icons-svelte/icons/bone';
import IconDroplet from '@tabler/icons-svelte/icons/droplet';
import IconFlask from '@tabler/icons-svelte/icons/flask';
import IconHeart from '@tabler/icons-svelte/icons/heart';
import IconLungs from '@tabler/icons-svelte/icons/lungs';
import IconSalad from '@tabler/icons-svelte/icons/salad';
import IconSeedling from '@tabler/icons-svelte/icons/seedling';
import IconShield from '@tabler/icons-svelte/icons/shield';
import type { SystemId } from './catalogue';
import type { Locale } from '../i18n.svelte';

export interface SystemInfo {
  id: SystemId;
  icon: typeof IconBone;
  label: Record<Locale, string>;
}

/** Body systems in the order they appear in the rail. */
export const SYSTEMS: SystemInfo[] = [
  { id: 'skeleton', icon: IconBone, label: { de: 'Skelett', en: 'Skeleton' } },
  { id: 'cardiovascular', icon: IconHeart, label: { de: 'Herz und Gefäße', en: 'Heart and vessels' } },
  { id: 'respiratory', icon: IconLungs, label: { de: 'Atmung', en: 'Breathing' } },
  { id: 'digestive', icon: IconSalad, label: { de: 'Verdauung', en: 'Digestion' } },
  { id: 'urinary', icon: IconDroplet, label: { de: 'Nieren und Blase', en: 'Kidneys and bladder' } },
  { id: 'reproductive', icon: IconSeedling, label: { de: 'Fortpflanzung', en: 'Reproduction' } },
  { id: 'endocrine', icon: IconFlask, label: { de: 'Hormondrüsen', en: 'Hormone glands' } },
  { id: 'immune', icon: IconShield, label: { de: 'Abwehr', en: 'Immune system' } },
];

export const SYSTEM_BY_ID = new Map(SYSTEMS.map((s) => [s.id, s]));
