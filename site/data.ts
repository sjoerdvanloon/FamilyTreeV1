// The tree of this page, and how a person, a link and a source look everywhere. It decides nothing about privacy:
// scripts/build.ts already took out who must not be in it.
import { type Fact, type FactType, fullName, type Grade, GRADES, type Link, type SourceKind, type Tree, type View } from '../src/contract.ts';
import { know, KNOW_WORDS, type Known, type KnowKey } from '../src/know.ts';
import { type Ancestor, GRADE_WORDS, Model } from '../src/model.ts';
import { type Child, el, svg } from './dom.ts';

const read = async (file: string): Promise<unknown> => {
  const answer = await fetch(`./data/${file}`);
  if (!answer.ok) throw Error(`data/${file}: ${answer.status}`);
  return answer.json();
};
export const [tree, view] = await Promise.all([read('tree.json') as Promise<Tree>, read('view.json') as Promise<View>]);
export const model = new Model(tree), full = view.view === 'full', stories = new Set(view.stories), ancestors = model.ancestors();
const sources = new Map(tree.sources.map(s => [s.id, s]));

export const FACT_WORDS: Record<FactType, string> = { birth: 'Geboren', baptism: 'Gedoopt', marriage: 'Getrouwd', divorce: 'Gescheiden', death: 'Overleden', burial: 'Begraven', residence: 'Woonplaats', occupation: 'Beroep', military: 'Dienst', emigration: 'Vertrokken', inheritance: 'Erfenis', mention: 'Genoemd', other: 'Overig' };
export const ROLE_WORDS: Record<Fact['people'][number]['role'], string> = { subject: '', partner: '', parent: 'als ouder', child: 'als kind', witness: 'als getuige', declarant: 'als aangever', other: 'genoemd' };
export const SEEN_WORDS = { original: 'origineel of scan gelezen', index: 'alleen index', transcription: 'afschrift', statement: 'verklaring' };
export const SOURCE_WORDS: Record<SourceKind, string> = { 'civil-record': 'Burgerlijke stand', 'church-book': 'Doop-, trouw- en begraafboeken', 'population-register': 'Bevolkingsregister', deed: 'Akten', 'memorial-card': 'Bidprentjes', newspaper: 'Kranten', book: 'Boeken', genealogy: 'Stambomen van anderen', family: 'Familie', other: 'Overig' };
const TONES: Record<Grade, string> = { A: 'good', F: 'info', B: 'warning', C: 'bad' };
const LEVELS: Record<Grade, string> = { A: 'sure', F: 'reported', B: 'likely', C: 'tentative' };

export const badge = (grade: Grade) => { const b = el('sj-badge', {}, GRADE_WORDS[grade]); b.setAttribute('tone', TONES[grade]); return b; };
export const openPerson = (id: string) => { location.hash = id; };
export const personButton = (id: string): Child => {
  const p = model.people.get(id);
  return p ? el('button', { type: 'button', className: 'person', onclick: () => openPerson(id) }, fullName(p)) : 'onbekend';
};
export const sourceLine = (ids: string[]) => {
  const known = ids.flatMap(id => sources.get(id) ?? []);
  return el('p', { className: 'quiet' }, known.length ? 'Bron: ' : 'Bron niet in deze versie', ...known.flatMap((s, i): Child[] => [i > 0 && '; ', s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : s.title, ` (${SEEN_WORDS[s.seen]})`]));
};
export const reasons = (l: Link) => l.reasons.flatMap(r => [el('p', {}, r.text), sourceLine(r.sources)]);
export function linkItem(l: Link): HTMLLIElement {
  const word = l.status === 'candidate' ? 'mogelijk ouder van' : l.status === 'refuted' ? 'geen ouder van' : 'ouder van';
  return el('li', {}, el('div', { className: 'row' }, personButton(l.from), word, personButton(l.to), l.status === 'refuted' ? el('sj-badge', {}, 'Weerlegd') : badge(l.grade)), ...reasons(l));
}

/** One small box per generation, from the root to this ancestor: how sure the step to each of them is. */
export const lineBar = (line: Ancestor[]) => el('span', { className: 'bar', ariaHidden: 'true' }, ...line.map(a => el('i', { className: `mark mark-${a.link?.grade ?? 'A'}` })));
export const gradeKey = () => el('p', { className: 'key' }, ...GRADES.map(g => el('span', {}, el('i', { className: `mark mark-${g}` }), GRADE_WORDS[g])));

const ICONS: Record<KnowKey | 'story', string[]> = {
  born: ['M12 3l2.7 5.7 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.5l6.3-.8z'],
  died: ['M12 3v18M6.5 8.5h11'],
  parents: ['M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9.5 18.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0', 'M6 9v3h12V9M12 12v4'],
  partner: ['M3 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0'],
  children: ['M9 5.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3.5 18.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M15.5 18.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0', 'M12 8.5V12M6 16v-4h12v4'],
  work: ['M3 8h18v12H3z', 'M9 8V5h6v3M3 13.5h18'],
  place: ['M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z', 'M9.7 9.8a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0'],
  story: ['M12.5 2.5c.6 4.2 5.5 6.3 5.5 11.7a6 6 0 0 1-12 0c0-2.5 1.2-4.2 2.5-5.4.2 1.9.9 2.9 2 3.2-.7-3.5-.2-7 2-9.5z'],
};
const icon = (key: keyof typeof ICONS, data: Record<string, string> = {}) => svg('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', ...data }, ...ICONS[key].map(d => svg('path', { d })));

const evidence = (facts: Known[]) => {
  const row = el('sj-evidence', { sure: GRADE_WORDS.A, reported: GRADE_WORDS.F, likely: GRADE_WORDS.B, tentative: GRADE_WORDS.C });
  row.append(...facts.map(f => icon(f.key, { 'data-label': f.label, 'data-value': f.value, 'data-level': f.grade ? LEVELS[f.grade] : 'unknown' })));
  return row;
};
/** What is known of somebody and how sure it is, as a row of icons. */
export const evidenceRow = (id: string) => { const row = evidence(know(model, id)), p = model.people.get(id); row.label = p ? fullName(p) : ''; return row; };
export const evidenceKey = () => {
  const row = evidence(Object.entries(KNOW_WORDS).map(([key, label]) => ({ key: key as KnowKey, label, value: '', grade: 'A' })));
  row.legend = true;
  return el('details', { className: 'legend' }, el('summary', {}, 'Wat betekenen de iconen?'), row);
};
export const storyTag = (id: string): Child => stories.has(id) && el('span', { className: 'story' }, icon('story'), 'Smeuïg verhaal');
