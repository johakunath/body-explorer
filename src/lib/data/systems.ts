import IconBarbell from '@tabler/icons-svelte/icons/barbell';
import IconBone from '@tabler/icons-svelte/icons/bone';
import IconBrain from '@tabler/icons-svelte/icons/brain';
import IconCirclesRelation from '@tabler/icons-svelte/icons/circles-relation';
import IconDroplet from '@tabler/icons-svelte/icons/droplet';
import IconFlask from '@tabler/icons-svelte/icons/flask';
import IconHeart from '@tabler/icons-svelte/icons/heart';
import IconLungs from '@tabler/icons-svelte/icons/lungs';
import IconMan from '@tabler/icons-svelte/icons/man';
import IconSalad from '@tabler/icons-svelte/icons/salad';
import IconSeedling from '@tabler/icons-svelte/icons/seedling';
import IconShield from '@tabler/icons-svelte/icons/shield';
import type { SystemId } from './catalogue';
import type { Locale } from '../i18n.svelte';

export interface SystemInfo {
  id: SystemId;
  icon: typeof IconBone;
  label: Record<Locale, string>;
  /**
   * Shown when the app opens. The other systems cover what lies beneath them
   * and are large, so they are switched on (and downloaded) on request.
   */
  initiallyVisible: boolean;
}

/** Body systems in the order they appear in the rail. */
export const SYSTEMS: SystemInfo[] = [
  { id: 'skeleton', icon: IconBone, label: { de: 'Skelett', en: 'Skeleton' }, initiallyVisible: true },
  { id: 'joints', icon: IconCirclesRelation, label: { de: 'Gelenke und Bänder', en: 'Joints and ligaments' }, initiallyVisible: false },
  { id: 'muscles', icon: IconBarbell, label: { de: 'Muskeln', en: 'Muscles' }, initiallyVisible: false },
  { id: 'cardiovascular', icon: IconHeart, label: { de: 'Herz und Gefäße', en: 'Heart and vessels' }, initiallyVisible: true },
  { id: 'nervous', icon: IconBrain, label: { de: 'Gehirn und Nerven', en: 'Brain and nerves' }, initiallyVisible: false },
  { id: 'respiratory', icon: IconLungs, label: { de: 'Atmung', en: 'Breathing' }, initiallyVisible: true },
  { id: 'digestive', icon: IconSalad, label: { de: 'Verdauung', en: 'Digestion' }, initiallyVisible: true },
  { id: 'urinary', icon: IconDroplet, label: { de: 'Nieren und Blase', en: 'Kidneys and bladder' }, initiallyVisible: true },
  { id: 'reproductive', icon: IconSeedling, label: { de: 'Fortpflanzung', en: 'Reproduction' }, initiallyVisible: true },
  { id: 'endocrine', icon: IconFlask, label: { de: 'Hormondrüsen', en: 'Hormone glands' }, initiallyVisible: true },
  { id: 'immune', icon: IconShield, label: { de: 'Abwehr', en: 'Immune system' }, initiallyVisible: true },
  { id: 'skin', icon: IconMan, label: { de: 'Haut', en: 'Skin' }, initiallyVisible: false },
];

export const SYSTEM_BY_ID = new Map(SYSTEMS.map((s) => [s.id, s]));
