// The barebones site: the fan of ancestors, everyone in a list, the research and the sources, and a dossier per person.
// It shows what is in data/tree.json and decides nothing: scripts/build.ts already took out who must not be in it.
import '@sjoerdvanloon/ui';
import '@sjoerdvanloon/ui-viz';
import { themeStyles } from '@sjoerdvanloon/ui/themes';
import { type Fact, type FactType, fullName, type Grade, type Link, type Person, type Tree, type View } from '../src/contract.ts';
import { formatDate } from '../src/dates.ts';
import { GRADE_WORDS, Model } from '../src/model.ts';
import { currentGeneration, STEP_WORDS, worklist } from '../src/worklist.ts';

const TABS = [['boom', 'Boom'], ['personen', 'Personen'], ['onderzoek', 'Onderzoek'], ['bronnen', 'Bronnen']] as const;
const FACT_WORDS: Record<FactType, string> = { birth: 'Geboren', baptism: 'Gedoopt', marriage: 'Getrouwd', divorce: 'Gescheiden', death: 'Overleden', burial: 'Begraven', residence: 'Woonplaats', occupation: 'Beroep', military: 'Dienst', emigration: 'Vertrokken', inheritance: 'Erfenis', mention: 'Genoemd', other: 'Overig' };
const ROLE_WORDS: Record<Fact['people'][number]['role'], string> = { subject: '', partner: '', parent: 'als ouder', child: 'als kind', witness: 'als getuige', declarant: 'als aangever', other: 'genoemd' };
const SEEN_WORDS = { original: 'origineel of scan gelezen', index: 'alleen index', transcription: 'afschrift', statement: 'verklaring' };
const TONES: Record<Grade, string> = { A: 'good', F: 'info', B: 'neutral', C: 'warning' };

type Child = Node | string | false | undefined;
/** An element with text and children. Text is never read as HTML. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== false && c !== undefined && c !== ''));
  return node;
}
function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw Error(`#${id} is missing`);
  return node as T;
}
const read = async (file: string): Promise<unknown> => {
  const answer = await fetch(`./data/${file}`);
  if (!answer.ok) throw Error(`data/${file}: ${answer.status}`);
  return answer.json();
};

const style = document.createElement('style');
style.textContent = themeStyles;
document.head.append(style);

const [tree, view] = await Promise.all([read('tree.json') as Promise<Tree>, read('view.json') as Promise<View>]);
const model = new Model(tree), sources = new Map(tree.sources.map(s => [s.id, s])), full = view.view === 'full';
const tabs = byId<HTMLElementTagNameMap['sj-tabs']>('tabs'), dialog = byId<HTMLElementTagNameMap['sj-dialog']>('dossier');

document.title = tree.title;
byId('title').textContent = tree.title;
byId('view').textContent = full ? 'Volledige versie, alleen voor deze computer.' : 'Openbare versie: wie nog kan leven, staat er niet in.';

const badge = (grade: Grade) => { const b = el('sj-badge', {}, GRADE_WORDS[grade]); b.setAttribute('tone', TONES[grade]); return b; };
const personButton = (id: string): Child => {
  const p = model.people.get(id);
  return p ? el('button', { type: 'button', className: 'person', onclick: () => { location.hash = id; } }, fullName(p)) : 'onbekend';
};
const sourceLine = (ids: string[]) => {
  const known = ids.flatMap(id => sources.get(id) ?? []);
  return el('p', { className: 'quiet' }, known.length ? 'Bron: ' : 'Bron niet in deze versie', ...known.flatMap((s, i): Child[] => [i > 0 && '; ', s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : s.title, ` (${SEEN_WORDS[s.seen]})`]));
};
const list = (...items: HTMLElement[]) => el('ul', { className: 'plain' }, ...items.map(i => i.localName === 'li' ? i : el('li', {}, i)));

function drawTree() {
  const fan = document.createElement('sj-fan-chart'), all = model.ancestors(), known = new Set(all.map(a => a.place));
  fan.lang = 'nl';
  fan.setAttribute('controls', '');
  const depth = Math.min(Math.max(...all.map(a => a.generation)), innerWidth < 600 ? 4 : 6);
  // The key is the place: somebody who is an ancestor twice stands in the fan twice.
  fan.nodes = all.map(a => ({
    key: String(a.place), place: a.place, label: fullName(a.person), note: model.years(a.person.id), more: known.has(a.place * 2) || known.has(a.place * 2 + 1),
    ...(a.link?.grade === 'B' || a.link?.grade === 'F' ? { certainty: 'likely' as const } : a.link?.grade === 'C' ? { certainty: 'tentative' as const } : {}),
  }));
  fan.generations = Math.max(depth, 2);
  fan.label = 'Voorouders';
  fan.addEventListener('fan-select', e => { const place = Number((e as CustomEvent<{ key: string }>).detail.key), found = all.find(a => a.place === place); if (found) location.hash = found.person.id; });
  const rows = [...new Set(all.map(a => a.generation))].map(g => el('li', {}, el('strong', {}, `Generatie ${g}: `), ...all.filter(a => a.generation === g).flatMap((a, i): Child[] => [i > 0 && ', ', personButton(a.person.id)])));
  byId('view-boom').replaceChildren(fan, el('h2', {}, 'Per generatie'), el('ul', { className: 'plain' }, ...rows));
}

function drawPeople() {
  const found = el('div'), input = el('input', { type: 'search', autocomplete: 'off' });
  const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const everyone = [...tree.people].sort((a, b) => a.surname.localeCompare(b.surname, 'nl') || a.given.localeCompare(b.given, 'nl'));
  const draw = () => {
    const words = flat(input.value).split(/\s+/).filter(Boolean);
    const hits = everyone.filter(p => { const text = flat([fullName(p), ...(p.alsoKnownAs ?? [])].join(' ')); return words.every(w => text.includes(w)); });
    found.replaceChildren(el('p', { className: 'quiet', role: 'status' }, `${hits.length} van ${everyone.length} personen`), list(...hits.map(p => el('li', { className: 'row' }, personButton(p.id), el('span', { className: 'quiet' }, model.years(p.id))))));
  };
  input.oninput = draw;
  draw();
  byId('view-personen').replaceChildren(el('label', { className: 'find' }, 'Zoek op naam', input), found);
}

function drawResearch() {
  const parts: Child[] = [];
  // Only the full version knows what was tried; the public one has no searches.
  if (full) {
    const tasks = worklist(tree), now = currentGeneration(tasks);
    parts.push(el('h2', {}, 'Wat nu te doen'), now === undefined ? el('p', {}, 'Iedereen die bekend is, is nagelopen. Een generatie verder.') : el('p', {}, `Generatie ${now} is aan de beurt.`),
      list(...tasks.filter(t => t.ancestor.generation === now && !t.passed).map(t => el('li', {}, personButton(t.ancestor.person.id), el('p', { className: 'quiet' }, t.open.map(s => STEP_WORDS[s]).join(' → '))))));
  }
  const open = tree.links.filter(l => l.type === 'parent' && l.status !== 'accepted');
  if (open.length) parts.push(el('h2', {}, 'Kandidaten en weerlegde ouders'), list(...open.map(linkItem)));
  parts.push(el('h2', {}, 'Onderzoekstijdlijn'), list(...view.timeline.map(r => el('li', {},
    el('strong', {}, r.title), el('p', { className: 'quiet' }, `${formatDate(r.at.slice(0, 10))} · ${r.people.length} personen · ${r.facts.length} feiten · ${r.sources.length} bronnen · ${r.raised.length} banden beter bewezen · ${r.refuted.length} weerlegd`), r.report ? el('p', {}, r.report) : undefined))));
  byId('view-onderzoek').replaceChildren(...parts.filter((p): p is Node => p instanceof Node));
}

function drawSources() {
  byId('view-bronnen').replaceChildren(el('p', { className: 'quiet' }, `${tree.sources.length} bronnen`), list(...tree.sources.map(s => el('li', {},
    s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : el('strong', {}, s.title), el('p', { className: 'quiet' }, [s.archive, s.reference, SEEN_WORDS[s.seen]].filter(Boolean).join(' · '))))));
}

function linkItem(l: Link): HTMLLIElement {
  const word = l.status === 'candidate' ? 'mogelijk ouder van' : l.status === 'refuted' ? 'geen ouder van' : 'ouder van';
  return el('li', {}, el('div', { className: 'row' }, personButton(l.from), word, personButton(l.to), l.status === 'refuted' ? el('sj-badge', {}, 'Weerlegd') : badge(l.grade)), ...reasons(l));
}
const reasons = (l: Link) => l.reasons.flatMap(r => [el('p', {}, r.text), sourceLine(r.sources)]);

function factItem(f: Fact, id: string): HTMLLIElement {
  const mine = f.people.find(p => p.person === id), others = f.people.filter(p => p.person !== id);
  const what = [f.value, f.date && formatDate(f.date), f.place].filter(Boolean).join(' · ');
  return el('li', {}, el('div', { className: 'row' }, el('strong', {}, FACT_WORDS[f.type]), mine && ROLE_WORDS[mine.role] ? el('span', {}, ROLE_WORDS[mine.role]) : undefined, what, badge(f.grade)),
    others.length ? el('p', {}, 'Met ', ...others.flatMap((p, i): Child[] => [i > 0 && ', ', personButton(p.person), ROLE_WORDS[p.role] && ` ${ROLE_WORDS[p.role]}`])) : undefined, f.note ? el('p', {}, f.note) : undefined, sourceLine(f.sources));
}

function dossier(p: Person) {
  const parts: HTMLElement[] = [], add = (title: string, ...items: HTMLElement[]) => { if (items.length) parts.push(el('h3', {}, title), list(...items)); };
  const relation = (id: string, l: Link) => el('li', {}, el('div', { className: 'row' }, personButton(id), badge(l.grade)), ...reasons(l));
  if (p.summary) parts.push(el('p', {}, p.summary));
  const cards = tree.media.filter(m => m.people.includes(p.id));
  if (cards.length) {
    const images = document.createElement('sj-image-list');
    images.setAttribute('present', '');
    images.setAttribute('label', 'Prentjes en foto\'s');
    images.items = cards.map(m => ({ id: m.id, src: `./media/${m.file}`, label: m.title, alt: m.title }));
    parts.push(el('h3', {}, 'Prentjes en foto\'s'), images, ...cards.flatMap(m => m.text ? [el('p', { className: 'text' }, m.text)] : []));
  }
  const when = (f: Fact) => f.date?.replace(/^[~<>]/, '') ?? '9999';
  add('Leven', ...[...(model.factsOf.get(p.id) ?? [])].sort((a, b) => when(a).localeCompare(when(b))).map(f => factItem(f, p.id)));
  add('Ouders', ...model.parents(p.id).map(l => relation(l.from, l)));
  add('Kandidaat-ouders en weerlegde ouders', ...tree.links.filter(l => l.type === 'parent' && l.to === p.id && l.status !== 'accepted').map(linkItem));
  add('Partners', ...tree.links.filter(l => l.type === 'partner' && l.status === 'accepted' && (l.from === p.id || l.to === p.id)).map(l => relation(l.from === p.id ? l.to : l.from, l)));
  add('Kinderen', ...model.children(p.id).map(l => relation(l.to, l)));
  add('Broers en zussen', ...model.siblings(p.id).map(s => el('li', { className: 'row' }, personButton(s.person.id), el('span', { className: 'quiet' }, [model.years(s.person.id), s.shared === 1 && 'één gedeelde ouder bekend'].filter(Boolean).join(' · ')))));
  add('Andere ouderbanden', ...tree.links.filter(l => l.type === 'parent' && l.status === 'accepted' && l.kind && l.kind !== 'birth' && (l.from === p.id || l.to === p.id)).map(l => relation(l.from === p.id ? l.to : l.from, l)));
  if (full && p.privateNote) parts.push(el('h3', {}, 'Privénotitie'), el('p', {}, p.privateNote));
  if (!parts.length) parts.push(el('p', {}, 'Over deze persoon staat niets in deze versie.'));
  dialog.heading = fullName(p);
  dialog.description = [model.years(p.id), p.alsoKnownAs?.length ? `ook ${p.alsoKnownAs.join(', ')}` : ''].filter(Boolean).join(' · ');
  const top = el('span', { tabIndex: -1 });
  dialog.replaceChildren(top, ...parts);
  if (!dialog.isOpen) { dialog.open(); return; }
  // From one person to the next: start at the top again, and keep the focus inside, because the button that was used is gone.
  top.focus({ preventScroll: true });
  top.scrollIntoView({ block: 'end' });
}

let current: string = TABS[0][0];
function route() {
  const hash = decodeURIComponent(location.hash.slice(1)), person = model.people.get(hash);
  if (TABS.some(([value]) => value === hash)) current = hash;
  tabs.value = current;
  for (const [value] of TABS) byId(`view-${value}`).hidden = value !== current;
  if (person) dossier(person);
  else if (dialog.isOpen) dialog.close();
}

tabs.label = 'Onderdelen';
tabs.idPrefix = 'view';
tabs.items = TABS.map(([value, label]) => ({ value, label }));
tabs.addEventListener('tab-change', e => { location.hash = (e as CustomEvent<{ value: string }>).detail.value; });
dialog.closeLabel = 'Sluiten';
dialog.addEventListener('dialog-close', () => { if (model.people.has(location.hash.slice(1))) location.hash = current; });
addEventListener('hashchange', route);
drawTree(); drawPeople(); drawResearch(); drawSources(); route();
