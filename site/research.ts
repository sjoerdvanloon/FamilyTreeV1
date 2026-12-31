// Onderzoek: what to do next, how deep the tree goes, what was ruled out, and what every round found.
import { formatDate } from '../src/dates.ts';
import { depth, depthPerRound } from '../src/depth.ts';
import { currentGeneration, STEP_WORDS, worklist } from '../src/worklist.ts';
import { ancestors, full, linkItem, personButton, tree, view } from './data.ts';
import { el, list } from './dom.ts';

const one = (n: number) => n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const two = (n: number) => Math.round(n * 100) / 100;

export function researchPage(page: HTMLElement) {
  const now = depth(ancestors), parts: Node[] = [];
  parts.push(el('h2', {}, 'Hoe diep is de stamboom?'), el('div', { className: 'stats' },
    el('sj-stat', { label: 'Bewezen diepte', value: one(now.proven), note: 'generaties, gemiddeld over alle takken' }), el('sj-stat', { label: 'Gevonden diepte', value: one(now.found), note: 'ook wat nog niet bewezen is' }), el('sj-stat', { label: 'Verste lijn', value: String(now.levels.length), note: 'generaties' })));
  const steps = depthPerRound(tree, view.timeline);
  if (steps.length > 1) parts.push(el('sj-timeseries', { label: 'Diepte na elke ronde', locale: 'nl', steps: steps.map((_, i) => i + 1), stepLabel: 'Ronde', yLabel: 'Generaties', yMin: 0,
    series: [{ key: 'found', label: 'Gevonden', values: steps.map(s => two(s.found)) }, { key: 'proven', label: 'Bewezen', values: steps.map(s => two(s.proven)) }] }));
  parts.push(el('details', {}, el('summary', {}, 'Per generatie'), el('div', { className: 'wide' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Generatie', 'Plaatsen', 'Gevonden', 'Bewezen'].map(h => el('th', { scope: 'col' }, h)))),
    el('tbody', {}, ...now.levels.map(l => el('tr', {}, ...[l.generation, l.places, l.found, l.proven].map(n => el('td', {}, n.toLocaleString('nl-NL'))))))))));
  // Only the full version knows what was tried; the public one has no searches.
  if (full) {
    const tasks = worklist(tree), turn = currentGeneration(tasks);
    parts.push(el('h2', {}, 'Wat nu te doen'), el('p', {}, turn === undefined ? 'Iedereen die bekend is, is nagelopen. Een generatie verder.' : `Generatie ${turn} is aan de beurt.`),
      list(...tasks.filter(t => t.ancestor.generation === turn && !t.passed).map(t => el('li', {}, personButton(t.ancestor.person.id), el('p', { className: 'quiet' }, t.open.map(s => STEP_WORDS[s]).join(' → '))))));
  }
  const open = tree.links.filter(l => l.type === 'parent' && l.status !== 'accepted');
  if (open.length) parts.push(el('h2', {}, 'Kandidaten en weerlegde ouders'), list(...open.map(linkItem)));
  parts.push(el('h2', {}, 'Wat elke ronde vond'), el('p', {}, el('a', { href: '#werkwijze' }, 'Zo loopt een ronde')), list(...view.timeline.map((r, i) => el('li', {},
    el('strong', {}, `${view.timeline.length - i}. ${r.title}`), el('p', { className: 'quiet' }, `${formatDate(r.at.slice(0, 10))} · ${r.people.length} personen · ${r.facts.length} feiten · ${r.sources.length} bronnen · ${r.raised.length} banden beter bewezen · ${r.refuted.length} weerlegd`),
    r.report ? el('p', {}, r.report) : '', r.people.length ? el('details', {}, el('summary', {}, 'Wie erbij kwam'), el('p', {}, ...r.people.flatMap((id, n) => [n ? ', ' : '', personButton(id)]))) : ''))));
  page.replaceChildren(...parts);
}
