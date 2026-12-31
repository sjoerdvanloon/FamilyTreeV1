// Boom: the ancestors as a fan, as a tree to zoom and drag, and per generation.
import { fullName } from '../src/contract.ts';
import { type Ancestor, GRADE_WORDS } from '../src/model.ts';
import { BOX, pedigree } from '../src/pedigree.ts';
import { ancestors, gradeKey, model, openPerson, personButton } from './data.ts';
import { type Child, detail, el, svg } from './dom.ts';
import { zoomPane } from './zoom.ts';

const deepest = Math.max(...ancestors.map(a => a.generation));
const WAYS = { waaier: 'Waaier', stamboom: 'Stamboom', generaties: 'Per generatie' };

function fan(): HTMLElement {
  const chart = el('sj-fan-chart', { lang: 'nl' }), known = new Set(ancestors.map(a => a.place));
  chart.setAttribute('controls', '');
  // The key is the place: somebody who is an ancestor twice stands in the fan twice.
  chart.nodes = ancestors.map(a => ({
    key: String(a.place), place: a.place, label: fullName(a.person), note: model.years(a.person.id), more: known.has(a.place * 2) || known.has(a.place * 2 + 1),
    ...(a.link?.grade === 'B' || a.link?.grade === 'F' ? { certainty: 'likely' as const } : a.link?.grade === 'C' ? { certainty: 'tentative' as const } : {}),
  }));
  chart.generations = Math.max(2, Math.min(deepest, innerWidth < 600 ? 4 : 6));
  chart.label = 'Voorouders';
  chart.addEventListener('fan-select', e => { const place = Number(detail<{ key: string }>(e).key), found = ancestors.find(a => a.place === place); if (found) openPerson(found.person.id); });
  return chart;
}

/** A name on at most two lines of the box. */
function twoLines(name: string): string[] {
  const most = 30, cut = name.length > most ? name.lastIndexOf(' ', most) : -1;
  const [first, second] = cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name, ''], short = (s: string) => s.length > most ? `${s.slice(0, most - 1)}…` : s;
  return second ? [short(first), short(second)] : [short(first)];
}
function box({ person, place, link }: Ancestor, x: number, y: number): SVGGElement {
  const name = fullName(person), years = model.years(person.id), grade = link?.grade ?? 'A';
  const node = svg('g', { class: `box box-${grade}`, role: 'button', tabindex: 0, 'data-place': place, 'aria-label': [name, years, link && GRADE_WORDS[grade]].filter(Boolean).join(', ') },
    svg('rect', { x, y: y - BOX.height / 2, width: BOX.width, height: BOX.height, rx: 9 }),
    svg('text', { x: x + 11, y: y - 9 }, ...twoLines(name).map((line, i) => svg('tspan', { x: x + 11, dy: i * 15 }, line))),
    svg('text', { x: x + 11, y: y + 22, class: 'years' }, years));
  node.addEventListener('click', () => openPerson(person.id));
  node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPerson(person.id); } });
  return node;
}
function drawn(under: HTMLElement) {
  const depths = [...new Set([3, 5, 7, deepest])].filter(d => d <= deepest);
  const select = el('select', {}, ...depths.map(d => el('option', { value: String(d) }, d === deepest ? `Alle ${d}` : String(d)))), find = el('input', { type: 'search', autocomplete: 'off', placeholder: 'Zoek een naam' }), names = el('datalist', { id: 'names' });
  select.value = String(depths.findLast(d => d <= 5) ?? deepest);
  find.setAttribute('list', 'names');
  const label = (a: Ancestor) => [fullName(a.person), model.years(a.person.id)].filter(Boolean).join(', '), byLabel = new Map(ancestors.map(a => [label(a), a]));
  names.append(...[...byLabel.keys()].map(value => el('option', { value })));
  const place = el('div');
  let pane: ReturnType<typeof zoomPane> | undefined;
  const draw = () => {
    const { boxes, width, height, generations } = pedigree(ancestors, Number(select.value)), at = new Map(boxes.map(b => [b.ancestor.place, b]));
    const lines = boxes.flatMap(b => {
      const child = at.get(b.ancestor.place >> 1);
      return child && b !== child ? svg('path', { class: `line line-${b.ancestor.link?.grade ?? 'A'}`, d: `M${child.x + BOX.width} ${child.y}h32V${b.y}H${b.x}` }) : [];
    });
    const heads = Array.from({ length: generations }, (_, i) => svg('text', { class: 'head', x: BOX.margin + i * BOX.column, y: 26 }, `Generatie ${i + 1}`));
    const drawing = svg('svg', { width, height, viewBox: `0 0 ${width} ${height}` }, ...heads, ...lines, ...boxes.map(b => box(b.ancestor, b.x, b.y)));
    pane = zoomPane(drawing, width, height, 'Stamboom, om te slepen en te zoomen');
    place.replaceChildren(pane.element);
    const root = drawing.querySelector('[data-place="1"]');
    if (root) pane.start(root);
  };
  select.onchange = draw;
  find.oninput = () => {
    const a = byLabel.get(find.value);
    if (!a) return;
    if (a.generation > Number(select.value)) { select.value = String(depths.find(d => d >= a.generation) ?? deepest); draw(); }
    const part = place.querySelector<SVGGElement>(`[data-place="${a.place}"]`);
    for (const old of place.querySelectorAll('.box.now')) old.classList.remove('now');
    if (part) { part.classList.add('now'); pane?.show(part); }
  };
  under.replaceChildren(el('div', { className: 'tools' }, el('label', {}, 'Generaties', select), el('label', {}, 'Ga naar', find, names)), el('p', { className: 'quiet' }, 'Sleep om te schuiven, zoom met het muiswiel of twee vingers, en klik op een naam voor het dossier.'), place, gradeKey());
  draw();
}

function perGeneration(): HTMLElement {
  return el('div', {}, ...[...new Set(ancestors.map(a => a.generation))].map(g => {
    const here = ancestors.filter(a => a.generation === g);
    return el('section', {}, el('h2', {}, `Generatie ${g}`), el('p', { className: 'quiet' }, `${here.length} van ${2 ** (g - 1)} gevonden`), el('p', {}, ...here.flatMap((a, i): Child[] => [i > 0 && ', ', personButton(a.person.id)])));
  }));
}

export function treePage(page: HTMLElement, way: string) {
  const now = way in WAYS ? way : 'waaier', under = el('div');
  const choice = el('sj-toggle-group', { shape: 'switch', label: 'Weergave', options: Object.entries(WAYS).map(([value, label]) => ({ value, label })), value: [now] });
  choice.addEventListener('selection-change', e => { const to = detail<{ value: string[] }>(e).value[0]; if (to) location.hash = `boom/${to}`; });
  page.replaceChildren(choice, under);
  if (now === 'stamboom') drawn(under);
  else under.replaceChildren(now === 'waaier' ? fan() : perGeneration());
}
