/** Interface strings. German first, English second. */

export type Locale = 'de' | 'en';

const STRINGS = {
  loading: { de: 'Modell wird geladen', en: 'Loading model' },
  loadError: { de: 'Das Modell konnte nicht geladen werden.', en: "The model couldn't be loaded." },
  retry: { de: 'Erneut versuchen', en: 'Try again' },
  systems: { de: 'Körpersysteme', en: 'Body systems' },
  systemLoadError: {
    de: 'Das konnte nicht geladen werden. Besteht eine Internetverbindung?',
    en: "That couldn't be loaded. Are you online?",
  },
  search: { de: 'Suchen', en: 'Search' },
  searchResults: { de: 'Suchergebnisse', en: 'Search results' },
  clearSearch: { de: 'Eingabe löschen', en: 'Clear search' },
  noResults: { de: 'Nichts gefunden', en: 'Nothing found' },
  showParts: { de: 'Teile anzeigen', en: 'Show parts' },
  hidePart: { de: 'Ausblenden', en: 'Hide' },
  showPart: { de: 'Einblenden', en: 'Show' },
  hideAll: { de: 'Alle ausblenden', en: 'Hide all' },
  showAll: { de: 'Alle einblenden', en: 'Show all' },
  back: { de: 'Zurück', en: 'Back' },
  resetView: { de: 'Ansicht zurücksetzen', en: 'Reset view' },
  showInBody: { de: 'Im Körper zeigen', en: 'Show in body' },
  close: { de: 'Schließen', en: 'Close' },
  about: { de: 'Über Body Explorer', en: 'About Body Explorer' },
  switchLanguage: { de: 'Switch to English', en: 'Auf Deutsch umschalten' },
  left: { de: 'links', en: 'left' },
  right: { de: 'rechts', en: 'right' },
  aboutIntro: {
    de: 'Ein 3D-Atlas des menschlichen Körpers zum gemeinsamen Entdecken und Nachschlagen.',
    en: 'A 3D atlas of the human body for exploring together and looking things up.',
  },
  aboutModels: { de: '3D-Modelle', en: '3D models' },
  aboutModelsText: {
    de: 'Die Modelle stammen aus Z-Anatomy (CC BY-SA 4.0), das auf BodyParts3D aufbaut, © The Database Center for Life Science (CC BY-SA 2.1 Japan). Das Gehirn geht auf „Brain for Blender“ von Anderson Winkler zurück (CC BY-SA 3.0), die Hirnnerven auf ein Modell des Centre for Anatomy and Human Identification der University of Dundee (CC BY 4.0). Für diese App wurden die Modelle vereinfacht und neu eingefärbt; die angepassten Modelle stehen ebenfalls unter CC BY-SA 4.0.',
    en: 'The models come from Z-Anatomy (CC BY-SA 4.0), which builds on BodyParts3D, © The Database Center for Life Science (CC BY-SA 2.1 Japan). The brain goes back to “Brain for Blender” by Anderson Winkler (CC BY-SA 3.0), the cranial nerves to a model by the Centre for Anatomy and Human Identification, University of Dundee (CC BY 4.0). They were simplified and recoloured for this app; the adapted models are also licensed CC BY-SA 4.0.',
  },
  aboutNames: { de: 'Namen', en: 'Names' },
  aboutNamesText: {
    de: 'Lateinische Begriffe folgen der Terminologia Anatomica (2. Auflage). Die deutschen Namen wurden für diese App von Hand zusammengestellt und geprüft; wo es keinen gebräuchlichen deutschen Namen gibt, steht der lateinische.',
    en: 'Latin terms follow Terminologia Anatomica (2nd edition). The German names were compiled and checked by hand for this app; where there is no common German name, the Latin term is shown.',
  },
  aboutCode: { de: 'Quellcode', en: 'Source code' },
  aboutCodeText: {
    de: 'Der Quellcode ist offen und steht unter der MIT-Lizenz.',
    en: 'The source code is open and licensed under the MIT licence.',
  },
  aboutDisclaimer: {
    de: 'Body Explorer dient dem Lernen und ersetzt keine ärztliche Beratung.',
    en: "Body Explorer is for learning and doesn't replace medical advice.",
  },
} as const;

export type StringKey = keyof typeof STRINGS;

const STORAGE_KEY = 'body-explorer.locale';

function initialLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'de' || stored === 'en') return stored;
  } catch {
    // Storage can be unavailable (private mode); fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
}

export const i18n = $state({ locale: initialLocale() });

export function setLocale(locale: Locale): void {
  i18n.locale = locale;
  document.documentElement.lang = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not persisted; the choice still holds for this visit.
  }
}

export function t(key: StringKey): string {
  return STRINGS[key][i18n.locale];
}
