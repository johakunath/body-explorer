/** Interface strings. German first, English second. */

/** Language of the interface and of the texts. */
export type Locale = 'de' | 'en';

/**
 * What the language button picks: German, English, or Latin. Latin changes
 * only the names of parts; the interface around them is German, as Latin
 * terms are how German anatomy names things.
 */
export type Language = Locale | 'la';

/** The button goes round in this order. */
export const LANGUAGES: readonly Language[] = ['de', 'en', 'la'];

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
  focusMode: { de: 'Freistellen', en: 'Isolate' },
  moreText: { de: 'Mehr wissen', en: 'Tell me more' },
  lessText: { de: 'Weniger', en: 'Less' },
  share: { de: 'Link teilen', en: 'Share link' },
  linkCopied: { de: 'Link kopiert', en: 'Link copied' },
  play: { de: 'Spielen und entdecken', en: 'Play and explore' },
  game: { de: 'Suchspiel', en: 'Find it' },
  bodyChoose: { de: 'Körper wählen', en: 'Choose a body' },
  bodyMale: { de: 'Mann', en: 'Man' },
  bodyFemale: { de: 'Frau', en: 'Woman' },
  bodyPreview: { de: 'In Arbeit: noch nicht vollständig', en: 'In development: not complete yet' },
  gameHint: { de: 'Tippe auf das gesuchte Körperteil.', en: 'Tap the part you are looking for.' },
  gameRight: { de: 'Richtig!', en: 'Correct!' },
  gameWrong: { de: 'Das ist: {name}. Versuch es noch einmal.', en: 'That is: {name}. Try again.' },
  gameShown: { de: 'Hier ist es.', en: 'Here it is.' },
  gameShow: { de: 'Zeig es mir', en: 'Show me' },
  gameFound: { de: '{count} gefunden', en: '{count} found' },
  tours: { de: 'Touren', en: 'Tours' },
  next: { de: 'Weiter', en: 'Next' },
  previous: { de: 'Zurück', en: 'Back' },
  done: { de: 'Fertig', en: 'Done' },
  stepOf: { de: '{step} von {total}', en: '{step} of {total}' },
  close: { de: 'Schließen', en: 'Close' },
  about: { de: 'Über Body Explorer', en: 'About Body Explorer' },
  // Named after the language the button switches to; English is named in English either way.
  switchToEnglish: { de: 'Switch to English', en: 'Switch to English' },
  switchToLatin: { de: 'Lateinische Namen zeigen', en: 'Show Latin names' },
  switchToGerman: { de: 'Deutsche Namen zeigen', en: 'Auf Deutsch umschalten' },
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
  aboutFemale: { de: 'Der Körper der Frau', en: 'The female body' },
  aboutFemaleText: {
    de: 'Für die Frau zeigt die App denselben Körper wie für den Mann und tauscht aus, was sich unterscheidet: Becken, Gebärmutter, Eileiter und Eierstöcke. Diese Teile stammen aus der 3D Reference Object Library des Human Reference Atlas (HuBMAP, CC BY 4.0), modelliert von Kristen Browne nach dem Visible Human Female der U.S. National Library of Medicine, einer Frau von 59 Jahren. Sie wurden für diese App verkleinert und in den Körper eingepasst. Scheide, Brust und Haut der Frau fehlen noch, weil es dafür keine frei nutzbare Vorlage gibt, die in diesen Körper passt.',
    en: 'For the woman the app shows the same body as for the man and swaps what differs: pelvis, uterus, uterine tubes and ovaries. These parts come from the 3D Reference Object Library of the Human Reference Atlas (HuBMAP, CC BY 4.0), modelled by Kristen Browne from the Visible Human Female of the U.S. National Library of Medicine, a woman aged 59. They were scaled down and fitted into the body for this app. The vagina, the breast and the female skin are still missing, because there is no freely usable model of them that fits this body.',
  },
  aboutNames: { de: 'Namen', en: 'Names' },
  aboutNamesText: {
    de: 'Lateinische Begriffe folgen der Terminologia Anatomica (2. Auflage). Die deutschen Namen wurden für diese App von Hand zusammengestellt und geprüft; wo es keinen gebräuchlichen deutschen Namen gibt, steht der lateinische. Mit „LA“ an der Sprachtaste zeigt die App alle Teile unter ihrem lateinischen Namen.',
    en: 'Latin terms follow Terminologia Anatomica (2nd edition). The German names were compiled and checked by hand for this app; where there is no common German name, the Latin term is shown. With “LA” on the language button every part is shown under its Latin name.',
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

function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && (LANGUAGES as readonly string[]).includes(stored)) return stored as Language;
  } catch {
    // Storage can be unavailable (private mode); fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
}

/** The interface language that goes with a choice on the language button. */
export function localeOf(language: Language): Locale {
  return language === 'la' ? 'de' : language;
}

const startLanguage = initialLanguage();

/** `language` is what the button shows and names follow; `locale` is the language of everything else. */
export const i18n = $state({ language: startLanguage, locale: localeOf(startLanguage) });

export function setLanguage(language: Language): void {
  i18n.language = language;
  i18n.locale = localeOf(language);
  document.documentElement.lang = i18n.locale;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Not persisted; the choice still holds for this visit.
  }
}

/** The language after the current one on the button. */
export function nextLanguage(): Language {
  return LANGUAGES[(LANGUAGES.indexOf(i18n.language) + 1) % LANGUAGES.length];
}

/** What the language button says it will do. */
export function switchLanguageLabel(): string {
  const next = nextLanguage();
  return t(next === 'de' ? 'switchToGerman' : next === 'en' ? 'switchToEnglish' : 'switchToLatin');
}

/** The string in the current language; `{name}` placeholders are filled from `values`. */
export function t(key: StringKey, values: Record<string, string | number> = {}): string {
  return STRINGS[key][i18n.locale].replace(/\{(\w+)\}/g, (match: string, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
