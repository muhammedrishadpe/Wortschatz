/** Topics in display order. Topics with the same area share a heading. */
export const TOPICS = [
  { id: 'programming', name: 'Programmieren', area: 'Technik', icon: 'code' },
  { id: 'data', name: 'Daten und Sicherheit', area: 'Technik', icon: 'lock' },
  { id: 'network', name: 'Netzwerk und Hardware', area: 'Technik', icon: 'router' },
  { id: 'interface', name: 'App und Oberfläche', area: 'Technik', icon: 'browser' },
  { id: 'projects', name: 'Systeme und Projekte', area: 'Technik', icon: 'topology-star-3' },
  { id: 'warehouse', name: 'Lager und Logistik', area: 'Technik', icon: 'package' },
  { id: 'career', name: 'Ausbildung und Karriere', area: 'Beruf', icon: 'school' },
  { id: 'business', name: 'Firma und Geld', area: 'Beruf', icon: 'briefcase' },
  { id: 'politics', name: 'Politik und Staat', area: 'Politik', icon: 'building-bank' },
  { id: 'society', name: 'Recht und Gesellschaft', area: 'Politik', icon: 'scale' },
  { id: 'colloquial', name: 'Umgangssprache', area: 'Alltag', icon: 'message-circle' },
  { id: 'home', name: 'Wohnen und Alltag', area: 'Alltag', icon: 'home' },
  { id: 'health', name: 'Gesundheit und Leben', area: 'Alltag', icon: 'heartbeat' },
  { id: 'feelings', name: 'Gefühle und Charakter', area: 'Alltag', icon: 'mood-smile' },
  { id: 'adjectives', name: 'Eigenschaften', area: 'Ausdruck', icon: 'palette' },
  { id: 'connectors', name: 'Kleine Wörter', area: 'Ausdruck', icon: 'puzzle' },
  { id: 'phrases', name: 'Feste Wendungen', area: 'Ausdruck', icon: 'quote' },
  { id: 'verbs', name: 'Verben A bis Z', area: 'Ausdruck', icon: 'run' },
  { id: 'verbs-preposition', name: 'Verben mit Präposition', area: 'Ausdruck', icon: 'link' },
  {
    id: 'verbs-um-ueber',
    name: 'Verben mit um, über, durch',
    area: 'Ausdruck',
    icon: 'arrows-shuffle',
  },
  {
    id: 'verbs-ver-ent',
    name: 'Verben mit ver, ent, miss, zer',
    area: 'Ausdruck',
    icon: 'arrows-split-2',
  },
];

export const AREAS = [...new Set(TOPICS.map((topic) => topic.area))];

export const LEVELS = ['B2', 'C1', 'C2'];

export const CARDS_PER_ROUND = 5;

/** After this many new words in one day the app suggests a break. */
export const NEW_WORDS_PER_DAY = 20;
