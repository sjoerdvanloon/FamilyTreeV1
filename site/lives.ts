// Levenslijnen: a line per life on one axis of years, so it shows who lived at the same time.
import { fullName } from '../src/contract.ts';
import { ancestors, model, openPerson, tree } from './data.ts';
import { detail, el } from './dom.ts';

const ERAS = [{ label: 'Tachtigjarige Oorlog', start: 1568, end: 1648 }, { label: 'Franse tijd', start: 1795, end: 1813 }, { label: 'Eerste Wereldoorlog', start: 1914, end: 1918 }, { label: 'Tweede Wereldoorlog', start: 1940, end: 1945 }];
const year = (date: string | undefined) => date ? { at: Number(date.replace(/^[~<>]/, '').slice(0, 4)), about: /^[~<>]|\//.test(date) } : undefined;

export function livesPage(page: HTMLElement) {
  // Of somebody who is an ancestor twice, the nearest place counts.
  const side = new Map<string, number>();
  for (const a of ancestors) if (!side.has(a.person.id)) side.set(a.person.id, a.generation === 1 ? 0 : a.place >> (a.generation - 2) === 2 ? 0 : 1);
  const items = tree.people.flatMap(p => {
    const ends = model.ends(p.id), born = year(ends.born?.date), died = year(ends.died?.date);
    if (!born && !died) return [];
    return [{ key: p.id, label: fullName(p), group: side.get(p.id) ?? 2, ...(born ? { start: born.at, startApprox: born.about } : {}), ...(died ? { end: died.at, endApprox: died.about } : {}), ...(p.living && !died ? { ongoing: true } : {}) }];
  });
  const first = Math.min(...items.map(i => i.start ?? i.end ?? Infinity));
  const chart = el('sj-timeline', { lang: 'nl', label: 'Levenslijnen', groups: [{ label: 'Vaderskant' }, { label: 'Moederskant' }, { label: 'Zijtakken' }], eras: ERAS.filter(e => e.end >= first), items });
  chart.setAttribute('controls', '');
  chart.addEventListener('timeline-select', e => openPerson(detail<{ key: string }>(e).key));
  page.replaceChildren(el('h2', {}, 'Wie leefde wanneer?'), el('p', {}, 'Elke lijn is een leven. Een rand die vervaagt is een jaar dat niet bekend of geschat is. Klik op een lijn voor het dossier.'),
    el('p', { className: 'quiet' }, `${items.length} van ${tree.people.length} personen; van de anderen is geen jaar bekend.`), items.length ? chart : '');
}
