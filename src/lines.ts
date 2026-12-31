// How far the lines go and how far they hold. A line is as strong as its weakest link, so the first link that is only likely
// is worth more work than another generation at the end.
import type { Tree } from './contract.ts';
import { type Ancestor, Model } from './model.ts';

export interface Line {
  end: Ancestor;
  /** The last generation up to which every link is documented or stated by the family. */
  safe: number;
}
export interface WeakLink {
  ancestor: Ancestor;
  /** Known ancestors that fall away when this link turns out wrong, this one included. */
  behind: number;
}

const FIRM = new Set(['A', 'F']);
/** Whether the link to the child holds: a record names it, or the family says so. */
export const firm = (a: Ancestor) => !a.link || FIRM.has(a.link.grade);
/** The generation in which each branch gets its own line: the great-grandparents. */
const BRANCH = 4;

/** Everybody on the way from the root to this ancestor, the root first. */
export function lineTo(ancestors: Ancestor[], place: number): Ancestor[] {
  const at = new Map(ancestors.map(a => [a.place, a])), out: Ancestor[] = [];
  for (let p = place; p >= 1; p >>= 1) { const a = at.get(p); if (a) out.unshift(a); }
  return out;
}

export function lines(tree: Tree): { longest: Line[]; weak: WeakLink[] } {
  const ancestors = new Model(tree).ancestors(), at = new Map(ancestors.map(a => [a.place, a]));
  const safe = new Map<number, number>(), behind = new Map<number, number>(), longest = new Map<number, Line>();
  // Nearest first, so the child is always there already.
  for (const a of ancestors) {
    const child = at.get(a.place >> 1), below = child ? safe.get(child.place) ?? 1 : 1;
    safe.set(a.place, firm(a) && (!child || below === child.generation) ? a.generation : below);
  }
  for (const a of ancestors.toReversed()) {
    const count = (behind.get(a.place) ?? 0) + 1;
    behind.set(a.place, count);
    behind.set(a.place >> 1, (behind.get(a.place >> 1) ?? 0) + count);
    if (a.generation < BRANCH) continue;
    const branch = a.place >> (a.generation - BRANCH), best = longest.get(branch), line = { end: a, safe: safe.get(a.place) ?? 1 };
    if (!best || a.generation > best.end.generation || (a.generation === best.end.generation && line.safe > best.safe)) longest.set(branch, line);
  }
  const weak = ancestors.filter(a => !firm(a) && safe.get(a.place) === a.generation - 1).map(ancestor => ({ ancestor, behind: behind.get(ancestor.place) ?? 1 }));
  return {
    longest: [...longest.values()].sort((a, b) => b.end.generation - a.end.generation || b.safe - a.safe),
    weak: weak.sort((a, b) => b.behind - a.behind || a.ancestor.generation - b.ancestor.generation),
  };
}
