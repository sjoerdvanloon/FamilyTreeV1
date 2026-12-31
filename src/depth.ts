// How deep a tree goes, as one figure: the average number of generations over all branches. A generation in which half of the
// places are filled counts for a half. "Proven" counts only people to whom every link from the root holds, so it falls when
// a link breaks and does not rise by adding names behind a guess.
import type { Grade, Link, Round, Tree } from './contract.ts';
import { firm } from './lines.ts';
import { type Ancestor, Model } from './model.ts';

export interface Level { generation: number; places: number; found: number; proven: number }
export interface Depth { found: number; proven: number; levels: Level[] }

export function depth(ancestors: Ancestor[]): Depth {
  const levels: Level[] = [], sure = new Set<number>();
  for (const a of ancestors) {
    if (firm(a) && (a.place === 1 || sure.has(a.place >> 1))) sure.add(a.place);
    const level = levels[a.generation - 1] ??= { generation: a.generation, places: 2 ** (a.generation - 1), found: 0, proven: 0 };
    level.found++;
    if (sure.has(a.place)) level.proven++;
  }
  const sum = (key: 'found' | 'proven') => levels.reduce((n, l) => n + l[key] / l.places, 0);
  return { found: sum('found'), proven: sum('proven'), levels };
}

/**
 * The depth after every round, oldest first: today's tree with each round taken away again. A link that was removed later is
 * in no list any more, so an old round can come out a little lower than it was; a link that was refuted counts from the start as wrong.
 */
export function depthPerRound(tree: Tree, rounds: Round[]): { title: string; found: number; proven: number }[] {
  const links = new Map<string, Link>(tree.links.map(l => [l.id, l])), out: { title: string; found: number; proven: number }[] = [];
  const back = (changes: [string, Grade, Grade][]) => { for (const [id, from] of changes) { const l = links.get(id); if (l) links.set(id, { ...l, grade: from }); } };
  for (const round of rounds) {
    const { found, proven } = depth(new Model({ ...tree, facts: [], links: [...links.values()] }).ancestors());
    out.unshift({ title: round.title, found, proven });
    back(round.raised); back(round.lowered);
    for (const id of round.links) links.delete(id);
  }
  return out;
}
