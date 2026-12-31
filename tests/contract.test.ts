import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FACT_TYPES, GRADES, SOURCE_KINDS, STEPS, type Tree } from '../src/contract.ts';
import { formatDate, isRealDate, yearRange } from '../src/dates.ts';
import { lines } from '../src/lines.ts';
import { Model } from '../src/model.ts';
import { validate } from '../src/validate.ts';
import { currentGeneration, worklist } from '../src/worklist.ts';
import { difference, EMPTY, isEmpty, record, snapshot } from '../src/timeline.ts';

const json = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const schema = json('contract/family-tree.schema.json');
const example = (): Tree => json('example/tree.json');
const rules = (tree: unknown) => validate(tree, schema).filter(p => p.level === 'error').map(p => `${p.rule} ${p.where}`);
/** The example with one thing changed. */
const changed = (change: (t: Tree) => void) => { const t = example(); change(t); return rules(t); };
const link = (t: Tree, id: string) => { const l = t.links.find(x => x.id === id); assert.ok(l); return l; };

test('the types and the schema hold the same words', () => {
  const d = schema.$defs;
  assert.deepEqual(d.grade.enum, [...GRADES]);
  assert.deepEqual(d.fact.properties.type.enum, [...FACT_TYPES]);
  assert.deepEqual(d.source.properties.kind.enum, [...SOURCE_KINDS]);
  assert.deepEqual(d.search.properties.step.enum, [...STEPS]);
});

test('the example follows the contract; an unread scan in the direct line is a warning', () => {
  const problems = validate(example(), schema);
  assert.deepEqual(problems.filter(p => p.level === 'error'), []);
  assert.deepEqual(problems.map(p => `${p.rule} ${p.where}`), ['scan l11', 'scan l12']);
});

test('the shape: unknown fields, wrong words, missing fields and ids that tell a name are errors', () => {
  assert.deepEqual(changed(t => { Object.assign(t.people[0] ?? {}, { birthday: '1988' }); }), ['shape tree.json']);
  assert.deepEqual(changed(t => { link(t, 'l1').grade = 'D' as 'A'; }), ['shape tree.json']);
  assert.deepEqual(changed(t => { delete (t as Partial<Tree>).facts; }), ['shape tree.json']);
  assert.deepEqual(changed(t => { t.root = 'noor-voorbeeld'; }), ['shape tree.json']);
  assert.deepEqual(rules(null), ['shape tree.json']);
});

test('the grades ask for evidence', () => {
  assert.deepEqual(changed(t => { link(t, 'l1').grade = 'A'; }), ['grade-a l1'], 'a family statement does not prove');
  assert.deepEqual(changed(t => { link(t, 'l13').reasons.pop(); }), ['two-reasons l13']);
  assert.deepEqual(changed(t => { for (const r of link(t, 'l13').reasons) r.sources = ['s3']; }), ['two-reasons l13'], 'two reasons from one source are one');
  assert.deepEqual(changed(t => { for (const r of link(t, 'l14').reasons) r.sources = []; }), ['refuted l14']);
  assert.deepEqual(changed(t => { link(t, 'l7').grade = 'F'; }), ['grade-f l7']);
});

test('nothing is built on a guess', () => {
  assert.deepEqual(changed(t => { link(t, 'l7').grade = 'C'; link(t, 'l9').grade = 'C'; }), ['built-on-guess p8']);
});

test('impossible families are errors', () => {
  const date = (id: string, value: string) => (t: Tree) => { const f = t.facts.find(x => x.id === id); assert.ok(f); f.date = value; };
  assert.deepEqual(changed(date('f11', '1912-01-01')), ['parent-age l7', 'parent-age l9']);
  assert.deepEqual(changed(date('f12', '1918-05')), ['parent-dead l7']);
  assert.deepEqual(changed(date('f3', '1920-02-31')), ['date f3']);
  assert.ok(changed(t => t.links.push({ ...link(t, 'l7'), id: 'l90', from: 'p1', to: 'p12' })).includes('own-ancestor p1'));
  assert.ok(changed(t => t.links.push({ ...link(t, 'l7'), id: 'l90', from: 'p14' })).includes('two-parents p4'));
  assert.ok(changed(t => { link(t, 'l7').from = 'p99'; }).includes('reference l7'));
});

test('dates', () => {
  assert.equal(formatDate('1802-05-03'), '3 mei 1802');
  assert.equal(formatDate('~1802'), 'omstreeks 1802');
  assert.equal(formatDate('1800/1805-02'), 'tussen 1800 en februari 1805');
  assert.deepEqual([yearRange('1802-05'), yearRange('~1802'), yearRange('<1802'), yearRange('>1802'), yearRange('1800/1805')], [[1802, 1802], [1792, 1812], [-Infinity, 1802], [1802, Infinity], [1800, 1805]]);
  assert.deepEqual(['1900-02-29', '1904-02-29', '1805/1800', '1802-13'].map(isRealDate), [false, true, false, false]);
});

test('the places in the pedigree follow the links', () => {
  const places = (t: Tree) => Object.fromEntries(new Model(t).ancestors().map(a => [a.place, a.person.id]));
  assert.deepEqual(places(example()), { 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4', 5: 'p5', 6: 'p6', 7: 'p7', 8: 'p8', 9: 'p9', 10: 'p10', 16: 'p12', 17: 'p13', 18: 'p19', 32: 'p15', 33: 'p16', 36: 'p20', 37: 'p21', 64: 'p17', 65: 'p18' });
  assert.deepEqual(new Model(example()).siblings('p4').map(s => [s.person.id, s.shared]), [['p11', 2]]);
});

test('a line is proven up to its first weak link, and that link carries everybody behind it', () => {
  const tree = example(), before = lines(tree), end = before.longest[0]?.end;
  assert.ok(end && before.longest[0]?.safe === end.generation);
  const parent = new Model(tree).ancestors().find(a => a.place === end.place >> 1), link = tree.links.find(l => l.id === parent?.link?.id);
  assert.ok(link && parent); link.grade = 'B';
  const after = lines(tree), weak = after.weak.find(w => w.ancestor.link?.id === link.id);
  assert.equal(after.longest[0]?.safe, parent.generation - 1);
  assert.ok(weak && weak.behind >= 2 && !after.weak.some(w => w.ancestor.place === end.place));
});

test('the worklist stays in the nearest open generation and follows the order', () => {
  const tree = example(), task = (id: string) => worklist(tree).find(t => t.ancestor.person.id === id);
  assert.equal(currentGeneration(worklist(tree)), 1);
  assert.deepEqual(task('p1')?.open.slice(0, 2), ['marriage', 'own-records'], 'family papers were done');
  assert.ok(task('p5')?.open.includes('own-records'), 'a record that is not public yet stays open');
  assert.ok(!task('p10')?.open.includes('marriage'), 'nothing found counts as tried');
  assert.ok(!task('p8')?.open.includes('church-books'), 'born after 1811');
  assert.equal(task('p4')?.passed, true, 'both parents documented');
  assert.equal(task('p5')?.passed, false);
});

test('a round records what changed, once', () => {
  const first = record(EMPTY, example(), 'Start', '2026-12-23T10:00Z');
  assert.throws(() => record(first, example(), 'Again', '2026-12-23T11:00Z'), /Nothing changed/);
  const later = example();
  Object.assign(link(later, 'l13'), { grade: 'A' });
  link(later, 'l5').status = 'refuted';
  later.facts.pop();
  assert.throws(() => record(first, later, 'Start', '2026-12-24T10:00Z'), /already a round/);
  const { rounds: [round], state } = record(first, later, 'Second', '2026-12-24T10:00Z');
  assert.deepEqual([round?.raised, round?.refuted, round?.removed, round?.people], [[['l13', 'B', 'A']], ['l5'], ['f29'], []]);
  assert.ok(isEmpty(difference(state, snapshot(later))));
});
