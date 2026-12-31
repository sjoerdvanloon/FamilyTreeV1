import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Tree } from '../src/contract.ts';
import { hiddenPeople, PrivacyError, publicTimeline, publicTree, storyIds } from '../src/privacy.ts';
import { record, EMPTY } from '../src/timeline.ts';

const NOW = 2026;
const example = (): Tree => JSON.parse(readFileSync(new URL('../example/tree.json', import.meta.url), 'utf8'));
const person = (t: Tree, id: string) => { const p = t.people.find(x => x.id === id); assert.ok(p); return p; };

test('hidden is everyone who is not known to be dead or older than 110', () => {
  assert.deepEqual([...hiddenPeople(example(), NOW)], ['p1', 'p2', 'p3', 'p7'], 'p7 has no date at all, so she is hidden');
});

test('a tentative death, an open date and "about" do not make somebody public too soon', () => {
  const t = example();
  t.facts.push({ id: 'f90', type: 'death', people: [{ person: 'p7', role: 'subject' }], grade: 'C', sources: [] });
  t.facts.push({ id: 'f91', type: 'birth', people: [{ person: 'p7', role: 'subject' }], date: '>1900', grade: 'A', sources: ['s2'] });
  t.facts.push({ id: 'f92', type: 'birth', people: [{ person: 'p2', role: 'subject' }], date: '~1910', grade: 'A', sources: ['s2'] });
  assert.ok(hiddenPeople(t, NOW).has('p7'));
  assert.ok(hiddenPeople(t, NOW).has('p2'));
});

test('the parent of a child who died young long ago is safe, the parent of one who died old is not by that alone', () => {
  const t = example();
  t.facts = t.facts.filter(f => f.id === 'f16');
  assert.ok(!hiddenPeople(t, 2030).has('p8'), 'the child lived in 1918');
  assert.ok(hiddenPeople(t, NOW).has('p8'), '1918 is not 110 years ago yet');
});

test('the public tree keeps empty places on the way up and nothing else of the hidden', () => {
  const out = publicTree(example(), NOW), text = JSON.stringify(out);
  assert.deepEqual(['p1', 'p2', 'p3'].map(id => person(out, id)), [
    { id: 'p1', given: 'Privé', surname: '', sex: 'f' }, { id: 'p2', given: 'Privé', surname: '', sex: 'm' }, { id: 'p3', given: 'Privé', surname: '', sex: 'f' }]);
  assert.ok(!out.people.some(p => p.id === 'p7'), 'nobody behind her is shown, so her place goes too');
  for (const word of ['Noor', 'Daan', 'Eva', 'Maria', 'Duin', '1988', '1955', 'privateNote', 'telefoonnummer', 'Eigen opgave']) assert.ok(!text.includes(word), word);
  assert.deepEqual(out.searches, []);
  assert.ok(person(out, 'p4').summary, 'the dead keep their story');
});

test('a hidden name in free text stops the build and says where', () => {
  const t = example();
  person(t, 'p4').summary = 'Vader van Daan Voorbeeld.';
  assert.throws(() => publicTree(t, NOW), (e: unknown) => e instanceof PrivacyError && /p4\.summary names p2/.test(e.message) && !e.message.includes('Daan'));
  t.privacy = { allowedNames: ['Daan Voorbeeld'] };
  assert.doesNotThrow(() => publicTree(t, NOW));
  const other = example();
  other.title = 'Kwartierstaat van NOOR  VOORBEELD';
  assert.throws(() => publicTree(other, NOW), PrivacyError);
});

test('private records, sources and pictures stay out', () => {
  const t = example();
  Object.assign(t.facts.find(f => f.id === 'f4') ?? {}, { private: true });
  Object.assign(t.sources.find(s => s.id === 's5') ?? {}, { private: true });
  t.media.push({ id: 'm2', kind: 'photo', file: 'samen.jpg', title: 'Samen', people: ['p4', 'p1'], sources: [] });
  person(t, 'p14').private = true;
  const out = publicTree(t, NOW);
  assert.ok(!out.facts.some(f => f.id === 'f4'));
  assert.ok(!JSON.stringify(out).includes('"s5"'));
  assert.deepEqual(out.media.map(m => m.id), ['m1'], 'a picture with somebody who is alive in it');
  assert.ok(!out.people.some(p => p.id === 'p14'));
});

test('of a story the public version only tells that there is one, and of the hidden not even that', () => {
  const t = example();
  person(t, 'p1').privateStory = 'Een verzonnen verhaal.';
  const out = publicTree(t, NOW);
  assert.ok(person(t, 'p17').privateStory?.includes('aambeeld') && !JSON.stringify(out).includes('aambeeld') && !JSON.stringify(out).includes('privateStory'));
  assert.deepEqual(storyIds(t, out), ['p17']);
  assert.deepEqual(storyIds(t, t), ['p1', 'p17'], 'the full version');
});

test('the public timeline names nobody who is hidden, also in a report', () => {
  const t = example(), out = publicTree(t, NOW);
  const [round] = publicTimeline(record(EMPTY, t, 'Start', '2026-12-23T10:00Z').rounds, t, out);
  assert.ok(round && !round.people.some(id => ['p1', 'p2', 'p3', 'p7'].includes(id)) && round.people.includes('p4'));
  assert.ok(!round.facts.includes('f1') && round.searches === 0);
  assert.throws(() => publicTimeline(record(EMPTY, t, 'Start', '2026-12-23T10:00Z', 'Gesproken met Eva Linde').rounds, t, out), PrivacyError);
});
