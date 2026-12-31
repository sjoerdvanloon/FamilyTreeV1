// The dossier of one person, in a dialog over the page.
import { type Fact, fullName, type Link, type Person } from '../src/contract.ts';
import { formatDate } from '../src/dates.ts';
import { firm, lineTo } from '../src/lines.ts';
import { ancestors, badge, evidenceRow, FACT_WORDS, full, lineBar, linkItem, model, personButton, reasons, ROLE_WORDS, sourceLine, stories, storyTag, tree } from './data.ts';
import { byId, type Child, el, list } from './dom.ts';

export const dialog = byId<HTMLElementTagNameMap['sj-dialog']>('dossier');

function factItem(f: Fact, id: string): HTMLLIElement {
  const mine = f.people.find(p => p.person === id), others = f.people.filter(p => p.person !== id);
  const what = [f.value, f.date && formatDate(f.date), f.place].filter(Boolean).join(' · ');
  return el('li', {}, el('div', { className: 'row' }, el('strong', {}, FACT_WORDS[f.type]), mine && ROLE_WORDS[mine.role] ? el('span', {}, ROLE_WORDS[mine.role]) : undefined, what, badge(f.grade)),
    others.length ? el('p', {}, 'Met ', ...others.flatMap((p, i): Child[] => [i > 0 && ', ', personButton(p.person), ROLE_WORDS[p.role] && ` ${ROLE_WORDS[p.role]}`])) : undefined, f.note ? el('p', {}, f.note) : undefined, sourceLine(f.sources));
}

/** How this ancestor hangs on the root: a box per generation, and in words how far it holds. */
function bond(p: Person): HTMLElement | undefined {
  const own = ancestors.find(a => a.person.id === p.id);
  if (!own?.link) return undefined;
  const line = lineTo(ancestors, own.place), weak = line.find(a => !firm(a));
  return el('div', { className: 'bond' }, lineBar(line), el('span', { className: 'quiet' }, `Generatie ${own.generation}. ${weak ? `De lijn hierheen is zeker tot en met generatie ${weak.generation - 1}.` : 'Elke stap hierheen is zeker.'}`));
}

export function showDossier(p: Person) {
  const parts: HTMLElement[] = [], add = (title: string, ...items: HTMLElement[]) => { if (items.length) parts.push(el('h3', {}, title), list(...items)); };
  const relation = (id: string, l: Link) => el('li', {}, el('div', { className: 'row' }, personButton(id), badge(l.grade)), ...reasons(l)), line = bond(p);
  parts.push(el('div', { className: 'row' }, evidenceRow(p.id), storyTag(p.id)));
  if (line) parts.push(line);
  if (p.summary) parts.push(el('p', {}, p.summary));
  if (stories.has(p.id)) parts.push(el('h3', {}, 'Smeuïg verhaal'), el('p', { className: 'text' }, p.privateStory ?? 'Over deze persoon is een smeuïg verhaal gevonden. Het staat alleen in de volledige versie, voor de familie.'));
  const cards = tree.media.filter(m => m.people.includes(p.id));
  if (cards.length) {
    const images = el('sj-image-list', { items: cards.map(m => ({ id: m.id, src: `./media/${m.file}`, label: m.title, alt: m.title })) });
    images.setAttribute('present', '');
    images.setAttribute('label', 'Prentjes en foto\'s');
    parts.push(el('h3', {}, 'Prentjes en foto\'s'), images, ...cards.flatMap(m => m.text ? [el('p', { className: 'text' }, m.text)] : []));
  }
  const when = (f: Fact) => f.date?.replace(/^[~<>]/, '') ?? '9999';
  add('Leven', ...[...(model.factsOf.get(p.id) ?? [])].sort((a, b) => when(a).localeCompare(when(b))).map(f => factItem(f, p.id)));
  add('Ouders', ...model.parents(p.id).map(l => relation(l.from, l)));
  add('Kandidaat-ouders en weerlegde ouders', ...tree.links.filter(l => l.type === 'parent' && l.to === p.id && l.status !== 'accepted').map(linkItem));
  add('Partners', ...model.partners(p.id).map(l => relation(l.from === p.id ? l.to : l.from, l)));
  add('Kinderen', ...model.children(p.id).map(l => relation(l.to, l)));
  add('Broers en zussen', ...model.siblings(p.id).map(s => el('li', { className: 'row' }, personButton(s.person.id), el('span', { className: 'quiet' }, [model.years(s.person.id), s.shared === 1 && 'één gedeelde ouder bekend'].filter(Boolean).join(' · ')))));
  add('Andere ouderbanden', ...tree.links.filter(l => l.type === 'parent' && l.status === 'accepted' && l.kind && l.kind !== 'birth' && (l.from === p.id || l.to === p.id)).map(l => relation(l.from === p.id ? l.to : l.from, l)));
  if (full && p.privateNote) parts.push(el('h3', {}, 'Privénotitie'), el('p', {}, p.privateNote));
  dialog.heading = fullName(p);
  dialog.description = [model.years(p.id), p.alsoKnownAs?.length ? `ook ${p.alsoKnownAs.join(', ')}` : ''].filter(Boolean).join(' · ');
  const top = el('span', { tabIndex: -1 });
  dialog.replaceChildren(top, ...parts);
  if (!dialog.isOpen) { dialog.open(); return; }
  // From one person to the next: start at the top again, and keep the focus inside, because the button that was used is gone.
  top.focus({ preventScroll: true });
  top.scrollIntoView({ block: 'end' });
}
