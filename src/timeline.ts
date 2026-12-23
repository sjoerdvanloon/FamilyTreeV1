// The research timeline: what each round added, worked out from the difference with the last recorded state.
import type { Grade, Link, Round, Tree } from './contract.ts';

export interface State {
  people: string[]; facts: string[]; sources: string[]; media: string[];
  links: Record<string, [Grade, Link['status']]>;
  searches: number;
}
export interface Timeline { rounds: Round[]; state: State }

const RANK: Record<Grade, number> = { C: 0, F: 1, B: 2, A: 3 };
const ids = (list: { id: string }[]) => list.map(x => x.id);

export const EMPTY: Timeline = { rounds: [], state: { people: [], facts: [], sources: [], media: [], links: {}, searches: 0 } };
export const snapshot = (t: Tree): State => ({
  people: ids(t.people), facts: ids(t.facts), sources: ids(t.sources), media: ids(t.media),
  links: Object.fromEntries(t.links.map(l => [l.id, [l.grade, l.status]])), searches: t.searches.length,
});

export function difference(before: State, after: State): Omit<Round, 'at' | 'title'> {
  const fresh = (a: string[], b: string[]) => { const old = new Set(a); return b.filter(id => !old.has(id)); };
  const out: Omit<Round, 'at' | 'title'> = {
    people: fresh(before.people, after.people), facts: fresh(before.facts, after.facts), sources: fresh(before.sources, after.sources), media: fresh(before.media, after.media),
    links: fresh(Object.keys(before.links), Object.keys(after.links)), raised: [], lowered: [], refuted: [],
    removed: [...fresh(after.people, before.people), ...fresh(after.facts, before.facts), ...fresh(after.sources, before.sources), ...fresh(after.media, before.media), ...fresh(Object.keys(after.links), Object.keys(before.links))],
    searches: Math.max(0, after.searches - before.searches),
  };
  for (const [id, [grade, status]] of Object.entries(after.links)) {
    const old = before.links[id];
    if (status === 'refuted' && old?.[1] !== 'refuted') out.refuted.push(id);
    if (old && old[0] !== grade) (RANK[grade] > RANK[old[0]] ? out.raised : out.lowered).push([id, old[0], grade]);
  }
  return out;
}

export const isEmpty = (d: Omit<Round, 'at' | 'title'>): boolean => Object.values(d).every(v => Array.isArray(v) ? !v.length : !v);

/** Newest first. Throws when there is nothing to record or the title was used before. */
export function record(timeline: Timeline, tree: Tree, title: string, at: string, report?: string): Timeline {
  const state = snapshot(tree), d = difference(timeline.state, state);
  if (isEmpty(d)) throw Error('Nothing changed since the last round.');
  if (timeline.rounds.some(r => r.title === title)) throw Error(`There is already a round "${title}".`);
  return { rounds: [{ at, title, ...(report ? { report } : {}), ...d }, ...timeline.rounds], state };
}
