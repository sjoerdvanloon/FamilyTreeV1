// Where every name stands in the drawn tree: a column per generation, the root on the left, a father above a mother.
import type { Ancestor } from './model.ts';

export const BOX = { width: 230, height: 58, column: 300, row: 76, margin: 20, top: 48 };
export interface Placed { ancestor: Ancestor; x: number; /** The middle. */ y: number }
export interface Pedigree { boxes: Placed[]; width: number; height: number; generations: number }

export function pedigree(ancestors: Ancestor[], depth: number): Pedigree {
  const shown = new Map(ancestors.filter(a => a.generation <= depth).map(a => [a.place, a])), boxes: Placed[] = [];
  let rows = 0;
  const put = (ancestor: Ancestor): number => {
    const parents = [ancestor.place * 2, ancestor.place * 2 + 1].flatMap(p => shown.get(p) ?? []).map(put);
    const y = parents.length ? ((parents[0] ?? 0) + (parents.at(-1) ?? 0)) / 2 : BOX.top + BOX.row * (rows++ + .5);
    boxes.push({ ancestor, x: BOX.margin + (ancestor.generation - 1) * BOX.column, y });
    return y;
  };
  const root = shown.get(1);
  if (root) put(root);
  const generations = Math.max(1, ...boxes.map(b => b.ancestor.generation));
  return { boxes, width: BOX.margin * 2 + (generations - 1) * BOX.column + BOX.width, height: BOX.top + BOX.row * rows + BOX.margin, generations };
}
