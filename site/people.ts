// Personen: everybody, to search, filter, sort and group.
import { defineList } from '@sjoerdvanloon/ui/lists';
import { fullName, type Grade, GRADES, type Person } from '../src/contract.ts';
import { yearRange } from '../src/dates.ts';
import { know, KNOW_WORDS } from '../src/know.ts';
import { GRADE_WORDS } from '../src/model.ts';
import { ancestors, badge, evidenceKey, evidenceRow, model, personButton, stories, storyTag, tree } from './data.ts';
import { detail, el, inSteps } from './dom.ts';

interface Row { p: Person; name: string; generation?: number; grade?: Grade; year?: number; missing: string[]; known: number; card: boolean }
const people = defineList<Row>({
  search: { label: 'Zoek op naam', placeholder: 'Zoek op naam', text: r => [r.name, ...(r.p.alsoKnownAs ?? [])] },
  filters: [
    { key: 'soort', label: 'Soort', type: 'choice', value: r => r.generation ? 'voorouder' : 'zijtak', options: [{ value: 'voorouder', label: 'Voorouder' }, { value: 'zijtak', label: 'Zijtak' }] },
    { key: 'band', label: 'Band met het kind', type: 'multi', value: r => r.grade, options: GRADES.map(value => ({ value, label: GRADE_WORDS[value] })) },
    { key: 'mist', label: 'Nog niet bekend', type: 'multi', value: r => r.missing, options: Object.entries(KNOW_WORDS).map(([value, label]) => ({ value, label })) },
    { key: 'jaar', label: 'Geboortejaar', type: 'range', value: r => r.year },
    { key: 'verhaal', label: 'Smeuïg verhaal', type: 'flag', value: r => stories.has(r.p.id) },
    { key: 'beeld', label: 'Prentje of foto', type: 'flag', value: r => r.card },
  ],
  sorts: [
    { key: 'naam', label: 'Achternaam', value: r => `${r.p.surname} ${r.p.given}` },
    { key: 'geboren', label: 'Geboortejaar', value: r => r.year, asc: 'Oudste eerst', desc: 'Jongste eerst' },
    { key: 'generatie', label: 'Generatie', value: r => r.generation, asc: 'Dichtbij eerst', desc: 'Ver weg eerst' },
    { key: 'bekend', label: 'Hoeveel bekend is', value: r => r.known, asc: 'Minst bekend eerst', desc: 'Meest bekend eerst' },
  ],
  groups: [{ key: 'achternaam', label: 'Achternaam', value: r => r.p.surname, unknown: 'Zonder achternaam' }, { key: 'generatie', label: 'Generatie', value: r => r.generation, name: v => `Generatie ${v}`, unknown: 'Zijtakken' }],
});

function rows(): Row[] {
  const near = new Map(ancestors.toReversed().map(a => [a.person.id, a])), pictured = new Set(tree.media.flatMap(m => m.people));
  return tree.people.map(p => {
    const facts = know(model, p.id), a = near.get(p.id), born = model.ends(p.id).born?.date, year = born ? yearRange(born).find(Number.isFinite) : undefined;
    return { p, name: fullName(p), missing: facts.filter(f => !f.grade).map(f => f.key), known: facts.filter(f => f.grade).length, card: pictured.has(p.id),
      ...(a ? { generation: a.generation } : {}), ...(a?.link ? { grade: a.link.grade } : {}), ...(year === undefined ? {} : { year }) };
  });
}
const row = (r: Row) => el('li', { className: 'who' }, el('div', { className: 'row' }, personButton(r.p.id), el('span', { className: 'quiet' }, [model.years(r.p.id), r.generation ? `generatie ${r.generation}` : 'zijtak'].filter(Boolean).join(' · ')), r.grade && badge(r.grade), storyTag(r.p.id)), evidenceRow(r.p.id));

export function peoplePage(page: HTMLElement, query: string) {
  const all = rows(), found = el('div'), count = el('p', { className: 'quiet', role: 'status' });
  const bar = el('sj-list-bar', { locale: 'nl', list: people, items: all, state: people.read(query), compact: true });
  const draw = () => {
    const { items, groups, total } = people.apply(all, bar.state);
    count.textContent = `${total} van ${all.length} personen`;
    if (!groups) { found.replaceChildren(total ? inSteps(items, row) : el('p', {}, 'Niemand gevonden. Haal een filter weg of probeer een andere schrijfwijze.')); return; }
    found.replaceChildren(...groups.map((g, i) => {
      const group = el('sj-list-group', { heading: g.label, count: g.count }), closed = i > 0 && total > 60;
      // The people of a closed group come into the page when it opens.
      const fill = () => { if (!group.childElementCount) group.append(inSteps(g.items, row)); };
      group.toggleAttribute('closed', closed);
      if (!closed) fill();
      group.addEventListener('group-toggle', e => { if (detail<{ open: boolean }>(e).open) fill(); });
      return group;
    }));
  };
  bar.addEventListener('list-change', e => {
    bar.state = detail<{ state: typeof bar.state }>(e).state;
    const next = String(people.write(bar.state));
    history.replaceState(null, '', `#personen${next ? `?${next}` : ''}`);
    draw();
  });
  page.replaceChildren(el('h2', {}, 'Personen'), bar, count, evidenceKey(), found);
  draw();
}
