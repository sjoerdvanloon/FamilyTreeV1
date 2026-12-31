// The types of contract/family-tree.schema.json. Change both together: tests/contract.test.ts compares the word lists.

export const GRADES = ['A', 'F', 'B', 'C'] as const;
export const FACT_TYPES = ['birth', 'baptism', 'marriage', 'divorce', 'death', 'burial', 'residence', 'occupation', 'military', 'emigration', 'inheritance', 'mention', 'other'] as const;
export const SOURCE_KINDS = ['civil-record', 'church-book', 'population-register', 'deed', 'memorial-card', 'newspaper', 'book', 'genealogy', 'family', 'other'] as const;
export const STEPS = ['family-papers', 'marriage', 'own-records', 'children-records', 'population-register', 'card-and-press', 'siblings-and-witnesses', 'church-books', 'court-and-notary'] as const;

export type Grade = (typeof GRADES)[number];
export type FactType = (typeof FACT_TYPES)[number];
export type SourceKind = (typeof SOURCE_KINDS)[number];
export type Step = (typeof STEPS)[number];
export type Role = 'subject' | 'partner' | 'parent' | 'child' | 'witness' | 'declarant' | 'other';

export interface Person {
  id: string;
  given: string;
  surname: string;
  alsoKnownAs?: string[];
  sex: 'm' | 'f' | 'unknown';
  living?: boolean;
  private?: boolean;
  summary?: string;
  /** Told only in the full version; the public one says that there is a story. */
  privateStory?: string;
  privateNote?: string;
}
export interface Fact {
  id: string;
  type: FactType;
  people: { person: string; role: Role }[];
  date?: string;
  place?: string;
  value?: string;
  grade: Grade;
  sources: string[];
  note?: string;
  privateNote?: string;
  private?: boolean;
}
export interface Link {
  id: string;
  type: 'parent' | 'partner';
  from: string;
  to: string;
  kind?: 'birth' | 'legal' | 'adoptive' | 'step' | 'foster';
  status: 'accepted' | 'candidate' | 'refuted';
  grade: Grade;
  reasons: { text: string; sources: string[] }[];
  privateNote?: string;
}
export interface Source {
  id: string;
  kind: SourceKind;
  title: string;
  seen: 'original' | 'index' | 'transcription' | 'statement';
  archive?: string;
  reference?: string;
  url?: string;
  accessed?: string;
  private?: boolean;
}
export interface Media {
  id: string;
  kind: 'memorial-card' | 'photo' | 'scan' | 'other';
  file: string;
  title: string;
  people: string[];
  text?: string;
  sources: string[];
  private?: boolean;
}
export interface Search {
  person: string;
  step: Step;
  date: string;
  result: 'found' | 'nothing' | 'ambiguous' | 'partial' | 'unavailable';
  where: string;
  note?: string;
  sources?: string[];
}
export interface Tree {
  $schema?: string;
  schema: 1;
  title: string;
  root: string;
  privacy?: { allowedNames?: string[] };
  people: Person[];
  facts: Fact[];
  links: Link[];
  sources: Source[];
  media: Media[];
  searches: Search[];
}

/** One research round in timeline.json: ids only, so it can be public once the hidden ones are taken out. */
export interface Round {
  at: string;
  title: string;
  report?: string;
  people: string[];
  facts: string[];
  sources: string[];
  media: string[];
  links: string[];
  raised: [link: string, from: Grade, to: Grade][];
  lowered: [link: string, from: Grade, to: Grade][];
  refuted: string[];
  removed: string[];
  searches: number;
}

/** What the site reads next to tree.json. */
export interface View {
  view: 'full' | 'public';
  timeline: Round[];
  /** Who has a `privateStory`: only ids of people who are in this version, never what it is about. */
  stories: string[];
}

export const isBirthParent = (l: Link): boolean => l.type === 'parent' && l.status === 'accepted' && (l.kind ?? 'birth') === 'birth';
export const fullName = (p: Person): string => [p.given, p.surname].filter(Boolean).join(' ') || 'Naam onbekend';
