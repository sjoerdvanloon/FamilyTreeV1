// What the pages work out: how sure each thing is, how deep the tree goes, where the boxes stand and how a round runs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Round, Tree } from '../src/contract.ts';
import { depth, depthPerRound } from '../src/depth.ts';
import { know } from '../src/know.ts';
import { lineTo } from '../src/lines.ts';
import { EVERY_ROUND, KINDS } from '../src/method.ts';
import { Model } from '../src/model.ts';
import { BOX, pedigree } from '../src/pedigree.ts';

const json = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const example = (): Tree => json('example/tree.json'), rounds = (): Round[] => json('example/timeline.json').rounds;

test('what is known of somebody: the least sure record counts, and an estimate is never sure', () => {
  const row = (id: string) => Object.fromEntries(know(new Model(example()), id).map(k => [k.key, k.grade]));
  assert.deepEqual(row('p4'), { born: 'A', died: 'A', parents: 'A', partner: 'F', children: 'F', work: 'A', place: 'F' });
  assert.deepEqual(row('p7'), { born: undefined, died: undefined, parents: undefined, partner: undefined, children: 'F', work: undefined, place: undefined });
  const t = example(), birth = t.facts.find(f => f.id === 'f11');
  assert.ok(birth); birth.date = '1880/1890';
  assert.equal(know(new Model(t), 'p8')[0]?.grade, 'B', 'a good source, and still an estimate');
});

test('the depth counts a generation for the part that is filled, and nothing proven behind a guess', () => {
  const d = depth(new Model(example()).ancestors());
  assert.deepEqual(d.levels.map(l => [l.found, l.proven]), [[1, 1], [2, 2], [4, 4], [3, 2], [3, 2], [4, 2], [2, 2]]);
  assert.equal(d.found, 1 + 1 + 1 + 3 / 8 + 3 / 16 + 4 / 32 + 2 / 64);
});

test('every round is worked out from the tree of today, and the last one is that tree', () => {
  const tree = example(), list = rounds(), steps = depthPerRound(tree, list), now = depth(new Model(tree).ancestors());
  assert.equal(steps.length, list.length);
  assert.equal(steps[0]?.title, 'Start van het voorbeeld');
  assert.deepEqual([steps.at(-1)?.found, steps.at(-1)?.proven], [now.found, now.proven]);
  assert.equal(steps[1]?.proven, steps[0]?.proven, 'the second round only found likely parents');
  assert.ok((steps[1]?.found ?? 0) > (steps[0]?.found ?? 0) && (steps[2]?.proven ?? 0) > (steps[1]?.proven ?? 0));
});

test('no two boxes of the drawn tree touch, a child stands between the parents, and the depth holds', () => {
  const all = new Model(example()).ancestors(), { boxes, width, height } = pedigree(all, 7), at = new Map(boxes.map(b => [b.ancestor.place, b]));
  assert.equal(boxes.length, all.length);
  for (const a of boxes) {
    assert.ok(a.x + BOX.width <= width && a.y + BOX.height / 2 <= height && a.y - BOX.height / 2 >= 0);
    for (const b of boxes) if (a !== b && a.x === b.x) assert.ok(Math.abs(a.y - b.y) >= BOX.height, `${a.ancestor.place} and ${b.ancestor.place}`);
    const [father, mother] = [at.get(a.ancestor.place * 2), at.get(a.ancestor.place * 2 + 1)];
    if (father && mother) assert.ok(father.y < a.y && a.y < mother.y);
  }
  assert.ok(pedigree(all, 3).boxes.every(b => b.ancestor.generation <= 3));
  assert.deepEqual(lineTo(all, 36).map(a => a.place), [1, 2, 4, 9, 18, 36]);
});

test('every flow runs from its start to an end, reaches every step, and names a skill that is there', () => {
  for (const flow of [EVERY_ROUND, ...Object.values(KINDS)]) {
    const reach = (from: number[], step: (n: number) => number[]) => { const seen = new Set(from); for (const n of seen) for (const m of step(n)) seen.add(m); return seen.size; };
    const of = (kind: string) => flow.steps.flatMap((s, i) => s.kind === kind ? [i + 1] : []), size = flow.steps.length;
    assert.equal(of('start').length, 1, flow.name);
    assert.ok(flow.lines.every(([a, b]) => a >= 1 && b >= 1 && a <= size && b <= size), flow.name);
    assert.equal(reach(of('start'), n => flow.lines.filter(l => l[0] === n).map(l => l[1])), size, `${flow.name}: from the start`);
    // A way that comes to nothing may stop at what it ruled out.
    const ends = [...of('end'), ...of('bad').filter(n => !flow.lines.some(l => l[0] === n))];
    assert.equal(reach(ends, n => flow.lines.filter(l => l[1] === n).map(l => l[0])), size, `${flow.name}: to an end`);
    for (const q of of('question')) assert.ok(flow.lines.filter(l => l[0] === q).every(l => l[2]) , `${flow.name}: an answer on every way out of a question`);
    if (flow.skill) assert.ok(existsSync(new URL(`../.claude/skills/${flow.skill}/SKILL.md`, import.meta.url)), flow.skill);
  }
});
