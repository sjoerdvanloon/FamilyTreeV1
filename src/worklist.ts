// What to do next: the fixed order of sources per person, and the gate that keeps the work in the nearest generation.
import type { Step, Tree } from './contract.ts';
import { yearRange } from './dates.ts';
import { type Ancestor, Model } from './model.ts';

export const STEP_WORDS: Record<Step, string> = {
  'family-papers': 'Papieren en verhalen thuis',
  marriage: 'Huwelijksakte met bijlagen',
  'own-records': 'Eigen geboorte en overlijden',
  'children-records': 'Overlijdens- en huwelijksakten van de kinderen',
  'population-register': 'Bevolkingsregister: gezin, adres en beroep',
  'card-and-press': 'Bidprentje, krant en foto',
  'siblings-and-witnesses': 'Broers en zussen, met getuigen',
  'church-books': 'Doop-, trouw- en begraafboeken',
  'court-and-notary': 'Weeskamer, notaris, schepenbank en erfenissen',
};
/** Which births a step can say something about. Edges are wide on purpose: a step too many costs less than one forgotten. */
const PERIOD: Record<Step, [from: number, to: number]> = {
  'family-papers': [1870, Infinity],
  marriage: [1770, Infinity],
  'own-records': [1730, Infinity],
  'children-records': [1730, Infinity],
  'population-register': [1770, 1940],
  'card-and-press': [1780, Infinity],
  'siblings-and-witnesses': [-Infinity, Infinity],
  'church-books': [-Infinity, 1811],
  'court-and-notary': [-Infinity, 1811],
};
const CLOSED = new Set(['found', 'nothing', 'ambiguous']);
const YEARS_PER_GENERATION = 30;

export interface Task {
  ancestor: Ancestor;
  born: number | undefined;
  open: Step[];
  /** Both parents documented, or every step tried: the generation behind may be looked for. */
  passed: boolean;
}

export function worklist(tree: Tree): Task[] {
  const model = new Model(tree), closed = new Set(tree.searches.filter(s => CLOSED.has(s.result)).map(s => `${s.person} ${s.step}`)), born = new Map<number, number>();
  const seen = new Set<string>(), out: Task[] = [];
  for (const ancestor of model.ancestors()) {
    const { person, place } = ancestor, dated = model.own(person.id, 'birth', 'baptism').find(f => f.date)?.date;
    const range = dated ? yearRange(dated).filter(Number.isFinite) : [];
    const child = born.get(place >> 1), year = range[0] ?? (child === undefined ? undefined : child - YEARS_PER_GENERATION);
    if (year !== undefined) born.set(place, year);
    if (seen.has(person.id)) continue;
    seen.add(person.id);
    const open = (Object.keys(PERIOD) as Step[]).filter(step => (year === undefined || (year >= PERIOD[step][0] && year <= PERIOD[step][1])) && !closed.has(`${person.id} ${step}`));
    const parents = model.parents(person.id);
    out.push({ ancestor, born: year, open, passed: !open.length || (parents.length === 2 && parents.every(l => l.grade === 'A')) });
  }
  return out;
}

/** The nearest generation in which somebody has not passed the gate; undefined when there is none. */
export const currentGeneration = (tasks: Task[]): number | undefined => tasks.filter(t => !t.passed).map(t => t.ancestor.generation).sort((a, b) => a - b)[0];
