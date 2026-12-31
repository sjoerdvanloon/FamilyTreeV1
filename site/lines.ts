// Lange lijnen: how far each line goes, how far it holds, and one line from person to person.
import { fullName } from '../src/contract.ts';
import { formatDate } from '../src/dates.ts';
import { firm, lines, lineTo } from '../src/lines.ts';
import { ancestors, badge, evidenceRow, gradeKey, lineBar, model, personButton, reasons, storyTag, tree } from './data.ts';
import { el } from './dom.ts';

const holds = (safe: number, total: number) => safe === total ? 'elke stap is zeker' : `zeker tot en met generatie ${safe}`;

export function linesPage(page: HTMLElement, chosen: string) {
  const { longest, weak } = lines(tree), most = longest[0]?.end.generation ?? 1, now = longest[Number(chosen) - 1] ?? longest[0];
  if (!now) { page.replaceChildren(el('h2', {}, 'Lange lijnen'), el('p', {}, 'Er zijn nog geen lijnen. Die beginnen bij de overgrootouders.')); return; }
  const rows = longest.map((line, i) => {
    const path = lineTo(ancestors, line.end.place), via = path[3], old = path.toReversed().map(a => model.ends(a.person.id).born?.date).find(Boolean), bar = lineBar(path);
    // Every box is as wide in all rows, so the longest bar is the longest line.
    bar.style.width = `${100 * path.length / most}%`;
    return el('button', { type: 'button', className: 'line-row', ariaPressed: String(line === now), onclick: () => { location.hash = `lijnen/${i + 1}`; } },
      el('span', {}, el('strong', {}, `Via ${via ? fullName(via.person) : 'onbekend'}`), el('small', {}, `${path.length} generaties, ${holds(line.safe, path.length)}`)), el('span', {}, bar), el('span', {}, el('strong', {}, fullName(line.end.person)), el('small', {}, old ? `oudste datum: ${formatDate(old)}` : 'nog geen datum')));
  });
  const path = lineTo(ancestors, now.end.place), first = path.find(a => !firm(a));
  const steps = path.map(a => el('li', { className: a.generation > now.safe ? 'unsure' : '' },
    a === first && el('p', { className: 'hint' }, 'Deze stap is niet bewezen. Iedereen vanaf hier hoort alleen bij de familie als hij klopt.'),
    el('div', { className: 'row' }, el('span', { className: 'number' }, String(a.generation)), personButton(a.person.id), el('span', { className: 'quiet' }, model.years(a.person.id)), a.link && badge(a.link.grade), storyTag(a.person.id)),
    a.person.summary && el('p', {}, a.person.summary), evidenceRow(a.person.id), a.link && el('details', {}, el('summary', {}, `Waarom ouder van ${fullName(path[a.generation - 2]?.person ?? a.person)}?`), ...reasons(a.link))));
  const heavy = weak.filter(w => w.behind > 1).slice(0, 10);
  page.replaceChildren(el('h2', {}, 'Hoe ver reikt de stamboom?'), el('p', {}, 'Per overgrootouder staat hier de lijn die het verst teruggaat. Elk vakje is één generatie. Kies een lijn om haar stap voor stap te volgen.'),
    el('div', { className: 'line-rows' }, ...rows), gradeKey(),
    el('h2', { id: 'line' }, `De lijn naar ${fullName(now.end.person)}`), el('ol', { className: 'steps' }, ...steps),
    ...(heavy.length ? [el('h2', {}, 'Zwakke schakels die veel dragen'), el('p', {}, 'Bewijs hier maakt de meeste voorouders in één keer zekerder.'),
      el('ul', { className: 'plain' }, ...heavy.map(w => el('li', { className: 'row' }, personButton(w.ancestor.person.id), 'als ouder van', personButton(w.ancestor.link?.to ?? ''), w.ancestor.link && badge(w.ancestor.link.grade), el('span', { className: 'quiet' }, `draagt ${w.behind} voorouders`))))] : []));
  if (chosen) document.getElementById('line')?.scrollIntoView({ block: 'start' });
}
